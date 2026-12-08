# Runtime street plates

The street is baked once, rather than running hundreds of textured DOM nodes and SVG filters while entering the shop. Desktop and portrait assets share the same interactive geometry.

The layout is now locked. See `BUILD-LAYERS.md` and `layer-manifest.json` for the complete independent layer set, separate door frame/leaf, 3x PNG interior, larger facade registration, and rectangle/art transition preview. Open `/?store-preview=graybox` in the running project for the rectangle-only version.

- `*-base.webp`: combined neighbors, street, facade and props. The matching individual `neighbors`, `street`, and `facade` files are retained for editing/export; the browser downloads only the combined base.
- `*-sky.webp`: indigo night grade with low warm haze.
- `*-glow-{red,amber,blue}.webp`: separate transparent light plates, including continuous radial falloffs, mist, matched lamp pools and broken wet reflections. Use normal alpha compositing. There are no polygon beams, runtime blur filters or blend modes.
- `sign-base.webp`: the approved script, with a closed, letter-height neon vinyl rim replacing the O. `sign-letter.webp` holds the one irregularly flickering i; `sign-record.webp` contains the rotating neon groove arcs and center label. All use matching red halos and warm-white cores.
- `interior.webp` (1200 × 1800), `interior-mobile.webp` (600 × 900): the same illustrated room used in the door, expanding portal and actual arrival frame. `interior-3x.webp` (1800 × 2700) is the larger export.
- `grain.png`: deterministic 64 × 64 transparent tile. No SVG turbulence or blending in the live grain overlay.

Desktop scene canvas: 3663 × 947, containing a 1221 × 740 world centered at x=1221 plus extended foreground. Portrait: 1146 × 596, containing a 382 × 466 world centered at x=382 plus foreground. Plate images preserve their intrinsic aspect ratio, so the architecture stays registered while the road continues to the screen edge. Geometry is stored in `artifacts/store-plates/*-geometry.json`.

Rebuild the static plates with local Chrome and Pillow:

```sh
node scripts/export-after-hours.mjs
node scripts/bake-store-plates.mjs
python scripts/flatten-store-plates.py
npm run build
```

The bake script reuses the editable DOM/CSS source in `artifacts/store-plates/source.html`. Window cover art and architecture are static: update that source and rebake when changing them. The live title vector source is `src/components/AfterHoursSignVector.tsx`. Keep interactive door/sign/role geometry in the hero CSS aligned with the capture dimensions.

`artifacts/store-plates/facade.css` controls the static OPEN neon, sandwich board, colored roof/masonry light and slogan backing. The board copy and organic `street-tree.svg` artwork are inserted during capture. A full capture updates the sky/trees/surfaces; use `--facade-only` on both bake and flatten commands for isolated facade edits. The live role signs use clean sans lettering, equal-height boards, and a single line per label. On mobile the three boards stack above the windows.

The cars use baked `foreground-{wagon,sedan}.webp` sprites with one warm rim, small body highlights, lens glow and mild edge softness. Their windows receive a live transform-only reflection, clipped by the corresponding `*-glass.svg` mask. It follows the car's 36-second cycle and stops with Pause motion, reduced motion and entry performance mode. To update only car art, use `--cars-only` on both bake and flatten commands.

For a title-only edit, use `node scripts/bake-store-plates.mjs --sign-only` and `python scripts/flatten-store-plates.py --sign-only` instead of recapturing the street. Transparent sprite backgrounds are checked during conversion. The latest grade boosts street/sky saturation by 18%, light plates by 12%, and the shared room by 10%; this is baked, with no live saturation filter. The cat eyes remain live small CSS elements, with static green glow and transform-only blinks/glances. Foreground cars clip at the viewport edge so their rooflines stay intact on shorter screens.

Only the portal transform, aperture clip, street opacity and entry light opacity receive temporary `will-change`. During entry, grain and cars disappear, ambient motion pauses, and the glow plates fade away. A bounded initial frame probe removes grain/cars and optional loops on slower devices. Motion controls and reduced-motion preferences remain independent of that quality tier.

Profile a production build with `node scripts/profile-store-entry.mjs <label>`. Test interaction and portrait layout with `node scripts/verify-store-entry.mjs`. Traces and screenshots go to `artifacts/`. Desktop CPU throttling and mobile emulation do not replace a physical Android test.
