# Record-store source layers

The standalone SVGs remain editable source artwork. The live website now uses baked WebP street and glow plates to keep the entry transition light; see `../store-baked/README.md` for that pipeline.

## Door

- `interior.svg`: 600 × 900 illustrated room with recessed shelves, a counter, hanging lamp and receding floor. `interior-3x.svg` is its 1800 × 2700 export. Runtime WebPs in `../store-baked/` use the same artwork in the door, portal and actual arrival frame.
- `door-panel.svg`: 200 × 440 panel with a transparent glass opening at (18,20,164,290). Swing around its left edge with `transform-origin: 0% 50%`.
- `door-glow.svg`: separate 600 × 900 amber light source. The live street uses the larger baked amber plate instead, with the door beam, window spill and lamp cones together.
- `door-assembly.svg`: self-contained registration preview with named `interior`, `panel`, and `glow` groups. The panel starts at (200,100); its hinge is x=200. The interior occupies (218,120,164,290).
- `manifest.json`: source dimensions, registration and current runtime selectors.

## Sign and street

- `after-hours-sign.svg`: red-neon “Emilio Santamaria” script with a full-height neon vinyl O, matching hot cores, halos, bloom, board reflections, mounting clips and wiring. The vector source is `src/components/AfterHoursSignVector.tsx`; the runtime component uses three baked sprites. One i flickers irregularly and the vinyl groove arcs turn slowly.
- `after-hours-sign-proof.png`: a raster artwork proof, not a browser screenshot.
- `foreground-wagon.svg` / `foreground-sedan.svg`: boxy 80s silhouettes with one warm rim, body highlights and lamp glow, baked into WebP sprites. They alternate approximately every 18 seconds, cropped along the bottom, and disappear during entry or on the low quality tier. `wagon-glass.svg` / `sedan-glass.svg` mask the moving red/amber window reflections; the reflection stops during entry and with either motion control.
- `street-tree.svg`: organic canopy, clustered leaves, textured bark and branching, baked into the street plate. The right-side partial graffiti fragment and the sky pole were removed during capture.
- `shop-mobile.svg`: standalone 900 × 1400 source composition with named groups. The actual current portrait screenshot is in `artifacts/store-review/mobile.png`; desktop and portrait baked layers are in `../store-baked/`.
- `sign-alternative.svg`: retained earlier marquee comparison.
- `street-texture.svg`: procedural texture source, baked into the street instead of filtered live.

## Regeneration

```sh
python scripts/prepare-after-hours.py
node scripts/export-after-hours.mjs
node scripts/export-store-layers.mjs
node scripts/bake-store-plates.mjs
python scripts/render-neon-proof.py
python scripts/flatten-store-plates.py
npm run build
```

The bake script retains the original editable street DOM/CSS in `artifacts/store-plates/source.html`. Update that source before rebaking static architecture or window covers. The individual facade, neighboring buildings, street, sky and light-family plates are retained alongside the combined runtime base.

The full door remains a focusable link. Hover/focus swings its panel; Enter/click starts the short skippable reveal. Escape skips it. Scrolling also expands the same room plate. Pause motion and reduced motion stop ambient loops and bypass entry animation. During entry, grain and cars disappear and ambient glows fade. Only four moving layers receive temporary promotion hints.
