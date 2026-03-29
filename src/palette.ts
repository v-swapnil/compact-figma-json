import { guessColorName } from "./color";
import type { PaletteJSON } from "./types";

// ─── Style Palette ──────────────────────────────────────────────────────────

export class StylePalette {
  private colors: Map<string, string> = new Map();
  private colorCounter = 0;
  private fonts: Map<string, string> = new Map();
  private fontCounter = 0;

  registerColor(hex: string): string | undefined {
    if (!hex || hex === "#000000") return undefined;
    if (!this.colors.has(hex)) {
      this.colorCounter++;
      const name = guessColorName(hex) || `c${this.colorCounter}`;
      this.colors.set(hex, name);
    }
    return this.colors.get(hex);
  }

  registerFont(family: string, style: string, size: number): string {
    const key = `${family}/${style}/${size}`;
    if (!this.fonts.has(key)) {
      this.fontCounter++;
      this.fonts.set(key, `f${this.fontCounter}`);
    }
    return this.fonts.get(key)!;
  }

  toJSON(): PaletteJSON {
    const result: PaletteJSON = {};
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
