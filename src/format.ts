import type { AnyNode, CompressedNode, ConvertOutput, LayoutGroup } from "./types";

// ─── Markdown Formatter ─────────────────────────────────────────────────────

export function toMarkdown(compact: ConvertOutput): string {
  const lines: string[] = [];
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

  function renderNode(node: AnyNode, indent = 0): void {
    const pad = "  ".repeat(indent);
    const n = node as CompressedNode;
    const typeName = n.name ? `${n.type}[${n.name}]` : n.type || "";
    const dims = n.w && n.h ? ` ${n.w}×${n.h}` : "";
    const pos = n.x !== undefined ? ` @(${n.x},${n.y})` : "";
    const text = n.text ? ` "${n.text}"` : "";
    const fill = n.fill ? ` fill:${n.fill}` : "";
    const font = n.font ? ` font:${n.font}` : "";
    const repeat = n._repeat ? ` ×${n._repeat}` : "";
    const stroke = n.stroke ? ` stroke:${n.stroke}` : "";
    const layout = "_layout" in node ? `[${(node as LayoutGroup)._layout}]` : "";
    const label = [typeName, layout].filter(Boolean).join(" ");

    lines.push(
      `${pad}- ${label}${dims}${pos}${text}${fill}${stroke}${font}${repeat}`
    );

    if (n.children) {
      n.children.forEach((c) => renderNode(c, indent + 1));
    }
    if ("items" in node && (node as LayoutGroup).items) {
      (node as LayoutGroup).items.forEach((c) => renderNode(c, indent + 1));
    }
  }

  compact.frames.forEach((f) => renderNode(f, 0));

  lines.push("\n## Stats\n");
  for (const [k, v] of Object.entries(compact.stats)) {
    lines.push(`- ${k}: ${v}`);
  }

  return lines.join("\n");
}
