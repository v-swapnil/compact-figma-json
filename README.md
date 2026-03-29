# compact-figma-json

Converts verbose Figma design JSON exports into a compact, structured format optimized for LLM context windows while preserving all information needed to rebuild the UI in code.

## Features

- **Color compression** — RGBA objects → hex strings (`#RRGGBB` / `#RRGGBBAA`)
- **Default stripping** — Removes zero rotations, empty arrays, opacity:1, and other defaults
- **Coordinate rounding** — Rounds positions and sizes to integers
- **Style deduplication** — Extracts repeated colors and fonts into a shared palette with named tokens
- **Identical node grouping** — Collapses 3+ identical elements into a single template with positions (e.g., 10 identical icons → 1 entry × 10)
- **Layout inference** — Detects rows, columns, and grids from absolute positioning
- **Multiple output formats** — JSON (default) or Markdown

## Installation

```bash
npm install
npm run build
```

## Usage

```bash
# JSON output (default)
node dist/compact-figma-json.js <input.json> [output.json]

# Markdown output (most compact for LLMs)
node dist/compact-figma-json.js <input.json> --md

# With ts-node (development)
npm run dev -- <input.json>
```

### Examples

```bash
# Convert a Figma export to compact JSON
node dist/compact-figma-json.js sample/buttons.json

# Convert to Markdown
node dist/compact-figma-json.js sample/buttons.json --md

# Specify output path
node dist/compact-figma-json.js sample/buttons.json output/buttons.compact.json
```

## Output Formats

### JSON (default)

Structured output with a style palette and compressed component tree:

```json
{
  "palette": {
    "colors": { "white": "#ffffff", "c1": "#3b82f6" },
    "fonts": { "f1": { "family": "Inter", "style": "Bold", "size": 16 } }
  },
  "frames": [
    {
      "type": "frame",
      "name": "BUTTONS",
      "w": 2206,
      "h": 2069,
      "children": [...]
    }
  ],
  "stats": {
    "originalNodes": 150,
    "compressedNodes": 42,
    "originalBytes": 85000,
    "compressedBytes": 12000,
    "compressionRatio": "86%",
    "estimatedTokens": 3000
  }
}
```

### Markdown (`--md`)

Flat, human-readable tree — the most token-efficient format:

```markdown
# Design Specification

## Style Tokens

### Colors
- `white`: #ffffff
- `c1`: #3b82f6

## Component Tree

- frame[BUTTONS] 2206×2069 @(-78,-2129) fill:white
  - rect 477×214 @(32,-1106) fill:c1
  - text 120×24 @(50,-1080) "Submit" font:f1
```

## How It Works

1. **Parse** — Reads the Figma JSON export (array of frames or a single node)
2. **Compress** — Walks the node tree, converting colors, stripping defaults, and shortening type names
3. **Deduplicate** — Registers colors and fonts in a shared palette, replacing inline values with tokens
4. **Group** — Detects 3+ sibling nodes with identical structure (ignoring position) and collapses them
5. **Infer layout** — Analyzes sibling positions to detect row, column, or grid arrangements
6. **Output** — Writes the compact result in JSON or Markdown format

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run directly with ts-node
npm run dev -- sample/buttons.json
```

## Project Structure

```
src/
  compact-figma-json.ts   # Main converter (TypeScript source)
dist/                      # Compiled JavaScript output
sample/
  buttons.json             # Example Figma JSON export
```

## License

MIT
