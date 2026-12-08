# Red-neon title studies

Three static lettering sketches for choosing the shop sign. These files are separate from the live storefront; no website components were changed for this review.

1. **After Hours** — two-line, connected monoline script. The warmest and most personal direction.
2. **Electric Corner** — rounded two-line capitals. The clearest street-level read.
3. **Nightline** — one slanted line on a low, wide board. More restrained and architectural; it will need a stacked adaptation for narrow mobile screens.

Each direction uses warm-white tube cores, red bloom, a thin electric-blue underline, and a small neon record icon. The sign's lit area should remain subordinate to the larger amber door glass when placed in the scene.

## Files

- `title-comparison.png`: labeled comparison of all three studies.
- `01-after-hours.svg` / `.png`
- `02-electric-corner.svg` / `.png`
- `03-nightline.svg` / `.png`

The SVG lettering is drawn as centerline paths with editable glow, tube and core strokes. It contains no font dependencies or raster images. Letter groups are named individually so one letter can flicker after a direction is selected. The review files are deliberately static.

Regenerate the SVGs and PNGs using `python scripts/sketch-neon-titles.py`. Pillow is required. The Windows font used for the comparison captions is not embedded in any export; the actual title artwork uses custom vector paths.
