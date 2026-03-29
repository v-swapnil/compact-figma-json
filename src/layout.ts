import type { AnyNode, CompressedNode, LayoutGroup } from "./types";

// ─── Spatial Layout Inference ───────────────────────────────────────────────

export function inferLayoutHints(nodes: AnyNode[]): AnyNode[] {
  if (!nodes || nodes.length < 2) return nodes;

  const sorted = [...nodes].filter(
    (n) => "x" in n && n.x !== undefined && "y" in n && n.y !== undefined
  ) as CompressedNode[];
  if (sorted.length < 2) return nodes;

  const yGroups = groupByApproximate(sorted, "y", 10);
  const xGroups = groupByApproximate(sorted, "x", 10);

  if (yGroups.length === 1 && sorted.length > 2) {
    return [{ _layout: "row", _gap: inferGap(sorted, "x", "w"), items: nodes }];
  }
  if (xGroups.length === 1 && sorted.length > 2) {
    return [{ _layout: "column", _gap: inferGap(sorted, "y", "h"), items: nodes }];
  }
  if (yGroups.length > 1 && xGroups.length > 1) {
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

// ─── Helpers ────────────────────────────────────────────────────────────────

function groupByApproximate(
  nodes: CompressedNode[],
  prop: "x" | "y",
  tolerance: number
): CompressedNode[][] {
  const groups: CompressedNode[][] = [];
  const sorted = [...nodes].sort((a, b) => (a[prop] || 0) - (b[prop] || 0));
  let currentGroup = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    if (
      Math.abs((sorted[i][prop] || 0) - (sorted[i - 1][prop] || 0)) <= tolerance
    ) {
      currentGroup.push(sorted[i]);
    } else {
      groups.push(currentGroup);
      currentGroup = [sorted[i]];
    }
  }
  groups.push(currentGroup);
  return groups;
}

function inferGap(
  nodes: CompressedNode[],
  posProp: "x" | "y",
  sizeProp: "w" | "h"
): number | undefined {
  const sorted = [...nodes].sort(
    (a, b) => (a[posProp] || 0) - (b[posProp] || 0)
  );
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = (sorted[i - 1][posProp] || 0) + (sorted[i - 1][sizeProp] || 0);
    const nextStart = sorted[i][posProp] || 0;
    gaps.push(nextStart - prevEnd);
  }
  if (gaps.length === 0) return undefined;
  const avgGap = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  return avgGap > 0 ? avgGap : undefined;
}
