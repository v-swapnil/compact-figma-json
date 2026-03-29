#!/usr/bin/env node

/**
 * Figma JSON → Compact LLM-Friendly Format Converter
 *
 * Converts verbose Figma design JSON exports into a compact, structured format
 * optimized for LLM context windows while preserving all information needed
 * to rebuild the UI in code.
 *
 * Usage:
 *   node scripts/figma-to-compact.js <input.json> [output.json]
 *   node scripts/figma-to-compact.js <input.json> --yaml  # YAML output
 *   node scripts/figma-to-compact.js <input.json> --md    # Markdown output
 *
 * What it does:
 *   - Converts RGBA colors → hex strings (#RRGGBB or #RRGGBBAA)
 *   - Strips default/zero values (rotation:0, empty arrays, opacity:1)
 *   - Rounds coordinates to integers
 *   - Flattens nested property objects
 *   - Deduplicates repeated styles into a color/style palette
 *   - Groups identical repeated elements (e.g. 10 identical icons → 1 entry × 10)
 *   - Infers semantic layout relationships from absolute positioning
 *   - Produces a hierarchical component tree with spatial grouping
 *   - Reports compression stats
 */

const fs = require("fs");
const path = require("path");

// ─── Color Utilities ────────────────────────────────────────────────────────

function rgbaToHex(r, g, b, a) {
  const hex = (v) => Math.round(v).toString(16).padStart(2, "0");
  const base = `#${hex(r)}${hex(g)}${hex(b)}`;
  return a !== undefined && a < 1 ? `${base}${hex(a * 255)}` : base;
}

function colorKey(r, g, b, a) {
  return rgbaToHex(r, g, b, a ?? 1);
}

// ─── Style Compression ─────────────────────────────────────────────────────

class StylePalette {
  constructor() {
    this.colors = new Map(); // hex → token name
    this.colorCounter = 0;
    this.fonts = new Map(); // "family/style/size" → token name
    this.fontCounter = 0;
  }

  registerColor(hex) {
    if (!hex || hex === "#000000") return undefined; // default black text
    if (!this.colors.has(hex)) {
      this.colorCounter++;
      // Try to name common colors
      const name = guessColorName(hex) || `c${this.colorCounter}`;
      this.colors.set(hex, name);
    }
    return this.colors.get(hex);
  }

  registerFont(family, style, size) {
    const key = `${family}/${style}/${size}`;
    if (!this.fonts.has(key)) {
      this.fontCounter++;
      this.fonts.set(key, `f${this.fontCounter}`);
    }
    return this.fonts.get(key);
  }

  toJSON() {
    const result = {};
    if (this.colors.size > 0) {
      result.colors = {};
      for (const [hex, name] of this.colors) {
        result.colors[name] = hex;
      }
    }
    if (this.fonts.size > 0) {
      result.fonts = {};
      for (const [key, name] of this.fonts) {
        const [family, style, size] = key.split("/");
        result.fonts[name] = { family, style, size: Number(size) };
      }
    }
    return result;
  }
}

function guessColorName(hex) {
  const map = {
    "#ffffff": "white",
    "#000000": "black",
    "#ff0000": "red",
    "#00ff00": "green",
    "#0000ff": "blue",
    "#ffff00": "yellow",
    "#ff6600": "orange",
    "#808080": "gray",
    "#c4c4c4": "lightGray",
    "#f5f5f5": "offWhite",
    "#333333": "darkGray",
    "#666666": "medGray",
  };
  return map[hex.toLowerCase()] || null;
}

// ─── Node Compression ───────────────────────────────────────────────────────

function compressFill(fill) {
  if (!fill) return null;
  if (fill.type === "SOLID" && fill.color) {
    const hex = colorKey(fill.color.r, fill.color.g, fill.color.b, fill.color.a);
    const opacity = fill.opacity !== undefined && fill.opacity < 1 ? fill.opacity : undefined;
    if (opacity !== undefined) {
      return { color: hex, opacity: Math.round(opacity * 100) / 100 };
    }
    return hex;
  }
  if (fill.type === "GRADIENT_LINEAR") {
    return { type: "gradient", opacity: fill.opacity };
  }
  return fill;
}

function compressStroke(stroke) {
  if (!stroke) return null;
  if (stroke.type === "SOLID" && stroke.color) {
    return colorKey(stroke.color.r, stroke.color.g, stroke.color.b, stroke.color.a);
  }
  return stroke;
}

function compressNode(node, palette, parentPos = { x: 0, y: 0 }) {
  const p = node.properties || {};
  const result = {};

  // Type (use short aliases)
  const typeMap = {
    FRAME: "frame",
    RECTANGLE: "rect",
    TEXT: "text",
    VECTOR: "icon",
    ELLIPSE: "ellipse",
    GROUP: "group",
    COMPONENT: "component",
    INSTANCE: "instance",
    LINE: "line",
    BOOLEAN_OPERATION: "bool",
  };
  result.type = typeMap[node.type] || node.type?.toLowerCase() || "unknown";

  // Name — only if semantically meaningful (not "Rectangle 337" etc.)
  const genericNamePattern = /^(Rectangle|Vector|Ellipse|Group|Frame|Line|Boolean)\s*\d*$/i;
  if (node.name && !genericNamePattern.test(node.name)) {
    result.name = node.name;
  }

  // Position & Size — use relative to parent, rounded
  if (p.position) {
    result.x = Math.round(p.position.x);
    result.y = Math.round(p.position.y);
  }
  if (p.size) {
    result.w = Math.round(p.size.width);
    result.h = Math.round(p.size.height);
  }

  // Rotation — only if non-zero
  if (p.rotation && p.rotation !== 0) {
    result.rotate = Math.round(p.rotation);
  }

  // Fills — compress and register in palette
  if (p.styles?.fills?.length > 0) {
    const fills = p.styles.fills.map(compressFill).filter(Boolean);
    if (fills.length === 1) {
      const fill = fills[0];
      if (typeof fill === "string") {
        const token = palette.registerColor(fill);
        result.fill = token || fill;
      } else if (fill.color) {
        const token = palette.registerColor(fill.color);
        result.fill = token || fill.color;
        if (fill.opacity !== undefined) result.opacity = fill.opacity;
      } else {
        result.fill = fill;
      }
    } else if (fills.length > 1) {
      result.fills = fills.map((f) => {
        if (typeof f === "string") return palette.registerColor(f) || f;
        return f;
      });
    }
  }

  // Strokes — only if present
  if (p.styles?.strokes?.length > 0) {
    const strokes = p.styles.strokes.map(compressStroke).filter(Boolean);
    if (strokes.length === 1) {
      const s = strokes[0];
      if (typeof s === "string") {
        const token = palette.registerColor(s);
        result.stroke = token || s;
      } else {
        result.stroke = s;
      }
    } else if (strokes.length > 1) {
      result.strokes = strokes;
    }
  }

  // Effects — only if present
  if (p.styles?.effects?.length > 0) {
    result.effects = p.styles.effects;
  }

  // Text properties
  if (p.text !== undefined) {
    result.text = p.text;
  }
  if (p.font) {
    const fontToken = palette.registerFont(p.font.family, p.font.style, p.font.size);
    result.font = fontToken;
  }
  if (p.alignment && p.alignment !== "LEFT") {
    result.align = p.alignment.toLowerCase();
  }

  // Layout properties (auto-layout, constraints, etc.)
  if (p.layout) {
    result.layout = p.layout;
  }
  if (p.constraints) {
    result.constraints = p.constraints;
  }
  if (p.padding) {
    result.padding = p.padding;
  }
  if (p.gap !== undefined) {
    result.gap = p.gap;
  }
  if (p.cornerRadius) {
    result.radius = p.cornerRadius;
  }
  if (p.opacity !== undefined && p.opacity < 1) {
    result.opacity = Math.round(p.opacity * 100) / 100;
  }
  if (p.visible === false) {
    result.visible = false;
  }
  if (p.overflow) {
    result.overflow = p.overflow;
  }

  // Children — recurse
  if (node.children?.length > 0) {
    const childPos = { x: result.x || 0, y: result.y || 0 };
    const compressedChildren = node.children.map((c) => compressNode(c, palette, childPos));

    // Group identical children
    result.children = groupIdenticalNodes(compressedChildren);
  }

  return result;
}

// ─── Grouping Identical Nodes ───────────────────────────────────────────────

function nodeFingerprint(node) {
  // Create fingerprint ignoring position (x, y) and id
  const { x, y, children, ...rest } = node;
  return JSON.stringify(rest);
}

function groupIdenticalNodes(nodes) {
  if (nodes.length <= 2) return nodes;

  const groups = [];
  const fingerprints = new Map();

  for (const node of nodes) {
    const fp = nodeFingerprint(node);
    if (!fingerprints.has(fp)) {
      fingerprints.set(fp, []);
    }
    fingerprints.get(fp).push(node);
  }

  for (const [fp, items] of fingerprints) {
    if (items.length >= 3) {
      // Collapse into a repeated element
      const { x, y, ...template } = items[0];
      groups.push({
        _repeat: items.length,
        _positions: items.map((n) => [n.x, n.y]),
        ...template,
      });
    } else {
      groups.push(...items);
    }
  }

  return groups;
}

// ─── Spatial Layout Inference ───────────────────────────────────────────────

function inferLayoutHints(nodes) {
  if (!nodes || nodes.length < 2) return nodes;

  // Analyze if children form rows/columns/grid
  const sorted = [...nodes].filter((n) => n.x !== undefined && n.y !== undefined);
  if (sorted.length < 2) return nodes;

  // Check for horizontal row (same y, different x)
  const yGroups = groupByApproximate(sorted, "y", 10);
  const xGroups = groupByApproximate(sorted, "x", 10);

  // Add layout hints as metadata
  if (yGroups.length === 1 && sorted.length > 2) {
    // All same Y → horizontal row
    return [{ _layout: "row", _gap: inferGap(sorted, "x", "w"), items: nodes }];
  }
  if (xGroups.length === 1 && sorted.length > 2) {
    // All same X → vertical column
    return [{ _layout: "column", _gap: inferGap(sorted, "y", "h"), items: nodes }];
  }
  if (yGroups.length > 1 && xGroups.length > 1) {
    // Potential grid
    const isGrid = yGroups.length >= 2 && xGroups.length >= 2;
    if (isGrid && yGroups.length * xGroups.length >= sorted.length * 0.8) {
      return [
        {
          _layout: "grid",
          _cols: xGroups.length,
          _rows: yGroups.length,
          items: nodes,
        },
      ];
    }
  }

  return nodes;
}

function groupByApproximate(nodes, prop, tolerance) {
  const groups = [];
  const sorted = [...nodes].sort((a, b) => (a[prop] || 0) - (b[prop] || 0));
  let currentGroup = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    if (Math.abs((sorted[i][prop] || 0) - (sorted[i - 1][prop] || 0)) <= tolerance) {
      currentGroup.push(sorted[i]);
    } else {
      groups.push(currentGroup);
      currentGroup = [sorted[i]];
    }
  }
  groups.push(currentGroup);
  return groups;
}

function inferGap(nodes, posProp, sizeProp) {
  const sorted = [...nodes].sort((a, b) => (a[posProp] || 0) - (b[posProp] || 0));
  const gaps = [];
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = (sorted[i - 1][posProp] || 0) + (sorted[i - 1][sizeProp] || 0);
    const nextStart = sorted[i][posProp] || 0;
    gaps.push(nextStart - prevEnd);
  }
  if (gaps.length === 0) return undefined;
  const avgGap = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  return avgGap > 0 ? avgGap : undefined;
}

// ─── Output Formatters ──────────────────────────────────────────────────────

function toMarkdown(compact) {
  const lines = [];
  lines.push("# Design Specification\n");

  if (compact.palette) {
    lines.push("## Style Tokens\n");
    if (compact.palette.colors) {
      lines.push("### Colors");
      for (const [name, hex] of Object.entries(compact.palette.colors)) {
        lines.push(`- \`${name}\`: ${hex}`);
      }
      lines.push("");
    }
    if (compact.palette.fonts) {
      lines.push("### Fonts");
      for (const [name, font] of Object.entries(compact.palette.fonts)) {
        lines.push(`- \`${name}\`: ${font.family} ${font.style} ${font.size}px`);
      }
      lines.push("");
    }
  }

  lines.push("## Component Tree\n");

  function renderNode(node, indent = 0) {
    const pad = "  ".repeat(indent);
    const typeName = node.name ? `${node.type}[${node.name}]` : node.type;
    const dims = node.w && node.h ? ` ${node.w}×${node.h}` : "";
    const pos = node.x !== undefined ? ` @(${node.x},${node.y})` : "";
    const text = node.text ? ` "${node.text}"` : "";
    const fill = node.fill ? ` fill:${node.fill}` : "";
    const font = node.font ? ` font:${node.font}` : "";
    const repeat = node._repeat ? ` ×${node._repeat}` : "";
    const stroke = node.stroke ? ` stroke:${node.stroke}` : "";
    const layout = node._layout ? ` [${node._layout}]` : "";

    lines.push(`${pad}- ${typeName}${dims}${pos}${text}${fill}${stroke}${font}${repeat}${layout}`);

    if (node.children) {
      node.children.forEach((c) => renderNode(c, indent + 1));
    }
    if (node.items) {
      node.items.forEach((c) => renderNode(c, indent + 1));
    }
  }

  compact.frames.forEach((f) => renderNode(f, 0));

  lines.push("\n## Stats\n");
  for (const [k, v] of Object.entries(compact.stats)) {
    lines.push(`- ${k}: ${v}`);
  }

  return lines.join("\n");
}

// ─── Main Converter ─────────────────────────────────────────────────────────

function convert(inputData) {
  const palette = new StylePalette();
  const frames = [];

  const data = Array.isArray(inputData) ? inputData : [inputData];

  for (const frame of data) {
    const compressed = compressNode(frame, palette);

    // Try to infer layout on top-level children
    if (compressed.children) {
      compressed.children = inferLayoutHints(compressed.children);
    }

    frames.push(compressed);
  }

  const paletteData = palette.toJSON();
  const output = {
    ...(Object.keys(paletteData).length > 0 ? { palette: paletteData } : {}),
    frames,
  };

  // Calculate stats
  const inputSize = JSON.stringify(inputData).length;
  const outputSize = JSON.stringify(output).length;
  output.stats = {
    originalNodes: countNodes(data),
    compressedNodes: countCompressedNodes(frames),
    originalBytes: inputSize,
    compressedBytes: outputSize,
    compressionRatio: `${Math.round((1 - outputSize / inputSize) * 100)}%`,
    estimatedTokens: Math.round(outputSize / 4), // rough estimate: ~4 chars per token
  };

  return output;
}

function countNodes(data) {
  let count = 0;
  function walk(node) {
    count++;
    if (node.children) node.children.forEach(walk);
  }
  (Array.isArray(data) ? data : [data]).forEach(walk);
  return count;
}

function countCompressedNodes(frames) {
  let count = 0;
  function walk(node) {
    count++;
    if (node.children) node.children.forEach(walk);
    if (node.items) node.items.forEach(walk);
  }
  frames.forEach(walk);
  return count;
}

// ─── CLI ────────────────────────────────────────────────────────────────────

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log("Usage: node figma-to-compact.js <input.json> [output] [--md|--yaml]");
    console.log("");
    console.log("Options:");
    console.log("  --md     Output as Markdown (most compact for LLMs)");
    console.log("  --json   Output as JSON (default, structured)");
    console.log("");
    console.log("Examples:");
    console.log("  node scripts/figma-to-compact.js src/lib/figma-design.json");
    console.log("  node scripts/figma-to-compact.js design.json output.md --md");
    process.exit(0);
  }

  const inputPath = path.resolve(args[0]);
  const flags = args.filter((a) => a.startsWith("--"));
  const positional = args.filter((a) => !a.startsWith("--"));
  const format = flags.includes("--md") ? "md" : "json";

  // Read input
  const raw = fs.readFileSync(inputPath, "utf-8");
  const inputData = JSON.parse(raw);

  // Convert
  const result = convert(inputData);

  // Format output
  let outputStr;
  let ext;
  if (format === "md") {
    outputStr = toMarkdown(result);
    ext = ".md";
  } else {
    outputStr = JSON.stringify(result, null, 2);
    ext = ".compact.json";
  }

  // Write output
  const outputPath = positional[1]
    ? path.resolve(positional[1])
    : inputPath.replace(/\.json$/, ext);

  fs.writeFileSync(outputPath, outputStr, "utf-8");

  // Print stats
  console.log("✓ Conversion complete");
  console.log(`  Input:  ${inputPath} (${(raw.length / 1024).toFixed(1)} KB)`);
  console.log(`  Output: ${outputPath} (${(outputStr.length / 1024).toFixed(1)} KB)`);
  console.log(`  Compression: ${result.stats.compressionRatio} reduction`);
  console.log(`  Nodes: ${result.stats.originalNodes} → ${result.stats.compressedNodes}`);
  console.log(`  Est. tokens: ~${result.stats.estimatedTokens}`);
}

main();
