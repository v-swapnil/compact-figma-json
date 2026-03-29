import { colorKey } from "./color";
import { StylePalette } from "./palette";
import type {
  FigmaNode,
  FigmaFill,
  FigmaStroke,
  CompressedNode,
  CompressedFill,
  RepeatedNode,
} from "./types";

// ─── Fill & Stroke Compression ──────────────────────────────────────────────

function compressFill(fill: FigmaFill): string | CompressedFill | null {
  if (!fill) return null;
  if (fill.type === "SOLID" && fill.color) {
    const hex = colorKey(fill.color.r, fill.color.g, fill.color.b, fill.color.a);
    const opacity =
      fill.opacity !== undefined && fill.opacity < 1 ? fill.opacity : undefined;
    if (opacity !== undefined) {
      return { color: hex, opacity: Math.round(opacity * 100) / 100 };
    }
    return hex;
  }
  if (fill.type === "GRADIENT_LINEAR") {
    return { type: "gradient", opacity: fill.opacity };
  }
  return fill as unknown as CompressedFill;
}

function compressStroke(stroke: FigmaStroke): string | FigmaStroke | null {
  if (!stroke) return null;
  if (stroke.type === "SOLID" && stroke.color) {
    return colorKey(stroke.color.r, stroke.color.g, stroke.color.b, stroke.color.a);
  }
  return stroke;
}

// ─── Node Compression ───────────────────────────────────────────────────────

const TYPE_MAP: Record<string, string> = {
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

const GENERIC_NAME_RE =
  /^(Rectangle|Vector|Ellipse|Group|Frame|Line|Boolean)\s*\d*$/i;

export function compressNode(
  node: FigmaNode,
  palette: StylePalette,
  _parentPos: { x: number; y: number } = { x: 0, y: 0 }
): CompressedNode {
  const p = node.properties || {};
  const result: CompressedNode = { type: "unknown" };

  result.type = TYPE_MAP[node.type || ""] || node.type?.toLowerCase() || "unknown";

  if (node.name && !GENERIC_NAME_RE.test(node.name)) {
    result.name = node.name;
  }

  if (p.position) {
    result.x = Math.round(p.position.x);
    result.y = Math.round(p.position.y);
  }
  if (p.size) {
    result.w = Math.round(p.size.width);
    result.h = Math.round(p.size.height);
  }
  if (p.rotation && p.rotation !== 0) {
    result.rotate = Math.round(p.rotation);
  }

  // Fills
  if (p.styles?.fills && p.styles.fills.length > 0) {
    const fills = p.styles.fills.map(compressFill).filter(Boolean) as (
      | string
      | CompressedFill
    )[];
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

  // Strokes
  if (p.styles?.strokes && p.styles.strokes.length > 0) {
    const strokes = p.styles.strokes
      .map(compressStroke)
      .filter(Boolean) as (string | FigmaStroke)[];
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

  // Effects
  if (p.styles?.effects && p.styles.effects.length > 0) {
    result.effects = p.styles.effects;
  }

  // Text properties
  if (p.text !== undefined) result.text = p.text;
  if (p.font) {
    result.font = palette.registerFont(p.font.family, p.font.style, p.font.size);
  }
  if (p.alignment && p.alignment !== "LEFT") {
    result.align = p.alignment.toLowerCase();
  }

  // Layout properties
  if (p.layout) result.layout = p.layout;
  if (p.constraints) result.constraints = p.constraints;
  if (p.padding) result.padding = p.padding;
  if (p.gap !== undefined) result.gap = p.gap;
  if (p.cornerRadius) result.radius = p.cornerRadius;
  if (p.opacity !== undefined && p.opacity < 1) {
    result.opacity = Math.round(p.opacity * 100) / 100;
  }
  if (p.visible === false) result.visible = false;
  if (p.overflow) result.overflow = p.overflow;

  // Children — recurse
  if (node.children && node.children.length > 0) {
    const childPos = { x: result.x || 0, y: result.y || 0 };
    const compressedChildren = node.children.map((c) =>
      compressNode(c, palette, childPos)
    );
    result.children = groupIdenticalNodes(compressedChildren);
  }

  return result;
}

// ─── Grouping Identical Nodes ───────────────────────────────────────────────

function nodeFingerprint(node: CompressedNode): string {
  const { x, y, children, ...rest } = node;
  return JSON.stringify(rest);
}

function groupIdenticalNodes(
  nodes: CompressedNode[]
): (CompressedNode | RepeatedNode)[] {
  if (nodes.length <= 2) return nodes;

  const groups: (CompressedNode | RepeatedNode)[] = [];
  const fingerprints = new Map<string, CompressedNode[]>();

  for (const node of nodes) {
    const fp = nodeFingerprint(node);
    if (!fingerprints.has(fp)) {
      fingerprints.set(fp, []);
    }
    fingerprints.get(fp)!.push(node);
  }

  for (const [, items] of fingerprints) {
    if (items.length >= 3) {
      const { x, y, ...template } = items[0];
      groups.push({
        _repeat: items.length,
        _positions: items.map((n) => [n.x ?? 0, n.y ?? 0] as [number, number]),
        ...template,
      } as RepeatedNode);
    } else {
      groups.push(...items);
    }
  }

  return groups;
}
