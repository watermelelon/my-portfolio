# Locked record-store artwork and transition

**Current transition:** the continuous street → door → layered aisle proof is
documented in [the new drop guide](../store-aisle/rough/README.md). Use
`node scripts/verify-aisle-dolly.mjs` for its checks. The street artwork and native
registration below remain valid; the single-room transition described later is
the archived previous version.

Use `layer-manifest.json` as the registration source. The native street coordinate system is shared by every layer. Desktop uses a 3663 × 947 canvas; portrait uses 1146 × 596. The central world begins one world-width from the left edge. `worldLayout` describes its responsive placement in the viewport.

The central facade is 12% wider on desktop and 7.5% wider in portrait. Its geometry is frozen in `../store-layers/framing.css` and `public/design/record-store-layout-lock.json` in the project.

## Separate layers

Each viewport has sky/far skyline, neighbors, pavement, facade shell, windows, props, three glow families, role signs, neon, cat body and cat eyes. `cat.webp` is also available as a combined convenience image. Props include the street trees, lamps, crates, boxes and sandwich board. Door frame and moving leaf remain separate SVGs, with their registration rectangles and hinge in the manifest. `interior-3x.png` is the 1800 × 2700 lossless room master; smaller WebPs are used by the live scene.

For an editable assembly, follow the manifest's layer order, then place the room and door pieces at their rectangles. For the optimized runtime, use `*-base.webp` instead of the separate neighbors/pavement/facade/windows/props, followed by the glow layers and live elements. Use either combined cat art or cat body + eyes. Do not stack combined and separate versions of the same artwork.

The local neon sprites preserve the single flickering letter and slowly turning record grooves. Car sprites have their own window masks. The moving window reflection now peaks at 56% opacity, a 30% reduction from the previous 80% peak; its cycle follows the car. All motion respects Pause motion, reduced motion and entry performance mode.

## Shared rectangle/art transition

Open `/?store-preview=graybox` in the running Vite project to review the rectangle-only version. The normal page uses the same `useStoreThreshold`, `projectThreshold`, timing functions and `StoreRoomFrame` component with the finished artwork.

1. The panel opens during the first 20% of the entry.
2. The clipped room expands from the measured door glass while the street fades.
3. Light rises to an 80% peak, then clears completely for the identical full-size room frame.
4. The collection receives focus. Escape or Skip transition bypasses the move.

The first visit takes 1.1 seconds; returning visits take 0.4 seconds. Pause/reduced motion enters directly. The street never scales and the room texture never exceeds its native viewport scale. Scroll uses the same aperture geometry. Hover/focus strengthens the door glow; there is no button covering the moving panel.

The rectangle and art captures/checks are in `artifacts/store-transition/`. Run `node scripts/verify-door-transition.mjs graybox` and `node scripts/verify-door-transition.mjs art` after building. Scene, keyboard and motion checks remain in `scripts/verify-store-entry.mjs`.

Scene images are decorative with empty alt text. Preserve the real h1 “Emilio Santamaria,” visible role text, 16px guidance and the door link's accessible name when integrating the exports.
