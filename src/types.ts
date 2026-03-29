// ─── Figma Input Types ──────────────────────────────────────────────────────

export interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface FigmaFill {
  type: string;
  color?: FigmaColor;
  opacity?: number;
}

export interface FigmaStroke {
  type: string;
  color?: FigmaColor;
}

export interface FigmaStyles {
  fills?: FigmaFill[];
  strokes?: FigmaStroke[];
  effects?: unknown[];
}

export interface FigmaFont {
  family: string;
  style: string;
  size: number;
}

export interface FigmaProperties {
  position?: { x: number; y: number };
  size?: { width: number; height: number };
  rotation?: number;
  styles?: FigmaStyles;
  text?: string;
  font?: FigmaFont;
  alignment?: string;
  layout?: unknown;
  constraints?: unknown;
  padding?: unknown;
  gap?: number;
  cornerRadius?: number;
  opacity?: number;
  visible?: boolean;
  overflow?: string;
}

export interface FigmaNode {
  id?: string;
  name?: string;
  type?: string;
  properties?: FigmaProperties;
  children?: FigmaNode[];
}

// ─── Compressed Output Types ────────────────────────────────────────────────

export interface CompressedFill {
  color?: string;
  opacity?: number;
  type?: string;
}

export interface CompressedNode {
  type: string;
  name?: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  rotate?: number;
  fill?: string | CompressedFill;
  fills?: (string | CompressedFill)[];
  opacity?: number;
  stroke?: string | FigmaStroke;
  strokes?: (string | FigmaStroke)[];
  effects?: unknown[];
  text?: string;
  font?: string;
  align?: string;
  layout?: unknown;
  constraints?: unknown;
  padding?: unknown;
  gap?: number;
  radius?: number;
  visible?: boolean;
  overflow?: string;
  children?: AnyNode[];
  _repeat?: number;
  _positions?: [number, number][];
  _layout?: string;
  _gap?: number;
  _cols?: number;
  _rows?: number;
  items?: AnyNode[];
}

export interface RepeatedNode extends CompressedNode {
  _repeat: number;
  _positions: [number, number][];
}

export interface LayoutGroup {
  _layout: string;
  _gap?: number;
  _cols?: number;
  _rows?: number;
  items: AnyNode[];
}

export type AnyNode = CompressedNode | RepeatedNode | LayoutGroup;

// ─── Palette Types ──────────────────────────────────────────────────────────

export interface FontInfo {
  family: string;
  style: string;
  size: number;
}

export interface PaletteJSON {
  colors?: Record<string, string>;
  fonts?: Record<string, FontInfo>;
}

// ─── Converter Output ───────────────────────────────────────────────────────

export interface ConvertOutput {
  palette?: PaletteJSON;
  frames: CompressedNode[];
  stats: {
    originalNodes: number;
    compressedNodes: number;
    originalBytes: number;
    compressedBytes: number;
    compressionRatio: string;
    estimatedTokens: number;
  };
}
