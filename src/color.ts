// ─── Color Utilities ────────────────────────────────────────────────────────

export function rgbaToHex(r: number, g: number, b: number, a?: number): string {
  const hex = (v: number): string => Math.round(v).toString(16).padStart(2, "0");
  const base = `#${hex(r)}${hex(g)}${hex(b)}`;
  return a !== undefined && a < 1 ? `${base}${hex(a * 255)}` : base;
}

export function colorKey(r: number, g: number, b: number, a?: number): string {
  return rgbaToHex(r, g, b, a ?? 1);
}

export function guessColorName(hex: string): string | null {
  const map: Record<string, string> = {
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
