#!/usr/bin/env node

/**
 * Figma JSON → Compact LLM-Friendly Format Converter
 *
 * Converts verbose Figma design JSON exports into a compact, structured format
 * optimized for LLM context windows while preserving all information needed
 * to rebuild the UI in code.
 */

import * as fs from "fs";
import * as path from "path";

import { StylePalette } from "./palette";
import { compressNode } from "./compress";
import { inferLayoutHints } from "./layout";
import { toMarkdown } from "./format";
import type {
  FigmaNode,
  CompressedNode,
  AnyNode,
  LayoutGroup,
  ConvertOutput,
} from "./types";

// ─── Main Converter ─────────────────────────────────────────────────────────

export function convert(inputData: FigmaNode | FigmaNode[]): ConvertOutput {
  const palette = new StylePalette();
  const frames: CompressedNode[] = [];

  const data = Array.isArray(inputData) ? inputData : [inputData];

  for (const frame of data) {
    const compressed = compressNode(frame, palette);

    if (compressed.children) {
      compressed.children = inferLayoutHints(compressed.children);
    }

    frames.push(compressed);
  }

  const paletteData = palette.toJSON();
  const output: ConvertOutput = {
    ...(Object.keys(paletteData).length > 0 ? { palette: paletteData } : {}),
    frames,
    stats: {
      originalNodes: 0,
      compressedNodes: 0,
      originalBytes: 0,
      compressedBytes: 0,
      compressionRatio: "",
      estimatedTokens: 0,
    },
  };

  const inputSize = JSON.stringify(inputData).length;
  const outputSize = JSON.stringify(output).length;
  output.stats = {
    originalNodes: countNodes(data),
    compressedNodes: countCompressedNodes(frames),
    originalBytes: inputSize,
    compressedBytes: outputSize,
    compressionRatio: `${Math.round((1 - outputSize / inputSize) * 100)}%`,
    estimatedTokens: Math.round(outputSize / 4),
  };

  return output;
}

function countNodes(data: FigmaNode | FigmaNode[]): number {
  let count = 0;
  function walk(node: FigmaNode): void {
    count++;
    if (node.children) node.children.forEach(walk);
  }
  (Array.isArray(data) ? data : [data]).forEach(walk);
  return count;
}

function countCompressedNodes(frames: CompressedNode[]): number {
  let count = 0;
  function walk(node: AnyNode): void {
    count++;
    if ("children" in node && (node as CompressedNode).children) {
      (node as CompressedNode).children!.forEach(walk);
    }
    if ("items" in node && (node as LayoutGroup).items) {
      (node as LayoutGroup).items.forEach(walk);
    }
  }
  frames.forEach(walk);
  return count;
}

// ─── CLI ────────────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.log(
      "Usage: compact-figma-json <input.json> [output] [--md|--json]"
    );
    console.log("");
    console.log("Options:");
    console.log("  --md     Output as Markdown (most compact for LLMs)");
    console.log("  --json   Output as JSON (default, structured)");
    console.log("");
    console.log("Examples:");
    console.log("  compact-figma-json design.json");
    console.log("  compact-figma-json design.json output.md --md");
    process.exit(0);
  }

  const inputPath = path.resolve(args[0]);
  const flags = args.filter((a) => a.startsWith("--"));
  const positional = args.filter((a) => !a.startsWith("--"));
  const format = flags.includes("--md") ? "md" : "json";

  const raw = fs.readFileSync(inputPath, "utf-8");
  const inputData: FigmaNode | FigmaNode[] = JSON.parse(raw);

  const result = convert(inputData);

  let outputStr: string;
  let ext: string;
  if (format === "md") {
    outputStr = toMarkdown(result);
    ext = ".md";
  } else {
    outputStr = JSON.stringify(result, null, 2);
    ext = ".compact.json";
  }

  const outputPath = positional[1]
    ? path.resolve(positional[1])
    : inputPath.replace(/\.json$/, ext);

  fs.writeFileSync(outputPath, outputStr, "utf-8");

  console.log("✓ Conversion complete");
  console.log(
    `  Input:  ${inputPath} (${(raw.length / 1024).toFixed(1)} KB)`
  );
  console.log(
    `  Output: ${outputPath} (${(outputStr.length / 1024).toFixed(1)} KB)`
  );
  console.log(`  Compression: ${result.stats.compressionRatio} reduction`);
  console.log(
    `  Nodes: ${result.stats.originalNodes} → ${result.stats.compressedNodes}`
  );
  console.log(`  Est. tokens: ~${result.stats.estimatedTokens}`);
}

main();
