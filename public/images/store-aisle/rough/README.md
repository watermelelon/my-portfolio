# Drop 1 — perspective and motion proof

This is the rough flat-color review requested before final art production. The
locked street illustration is retained in the app. These are **not** the final
street, lighting or aisle exports from drops 2–4.

## Try the build

Use the normal homepage. Scroll, or focus the door and press Enter. Click playback
takes 1500 ms (1050 ms after the first visit in this tab); Escape / Skip transition
lands immediately. Browse work and the rest of the menu bypass the walk.

- `/?aisle-guides` adds the VP crosshair during the live walk.
- `/?store-preview=graybox&aisle-guides` replaces the street with rough shapes too.
- Pause motion / prefers-reduced-motion uses a 220 ms crossfade to the final wall.
- Scroll backward to reverse all three beats. No scroll locking, wheel interception,
  custom scrollbar, WebGL, or canvas animation is used.

## Perspective contract

**VP = 50% x, 45% y** in both formats:

| Format | Canvas | VP in pixels | Back-wall start scale |
| --- | --- | --- | --- |
| Desktop | 2560 × 1440 | 1280, 648 | 1/3 |
| Portrait | 1080 × 1920 | 540, 864 | 1/2.6 |

The mobile shelf and lamp geometry is projected again with a shorter corridor;
it is not a crop of the desktop. The layer canvases all begin at 0,0. Geometry is
normalized, so viewport aspect changes preserve the same VP. Near shelves have
softness baked into the WebP; the editable SVG retains the underlying paths.

Door glow center / aisle ambient light color: **#ffe2ae** for both. This identifies
the shared illumination hue, not the dark wall paint. All glow plates use ordinary
alpha. There are no runtime SVG filters, blend modes or CSS blur filters.

## Files

Each format includes seven aligned `aisle-*.webp` plates, matching SVG geometry,
an editable grouped `aisle-layered-source.svg`, a named-layer RGB8 PSD, a separate
perspective-guide PNG, and a composite first-frame WebP. The PSD's `vp-guide-50-45`
layer is hidden by default. All seven art layers have normal blending and straight
alpha. The source PSDs are uncompressed; the delivery ZIP compresses them.

`door-leaf-left.svg` and `door-leaf-right.svg` are closed, front-facing, vector
leaves with transparent glass. Each local viewBox is 100 × 440. Left hinge is
(0,220), right hinge (100,220); the SVG metadata records those coordinates. In
the app both leaves are positioned from the actual door aperture, with a separate
CSS door frame. Full-canvas street registration and the final door surrounds are
part of drop 2, not this interior proof.

`layer-manifest.json` records dimensions, light colors, registration, and bytes.
The seven desktop plus seven portrait WebP plates total about 181 KB. Source files
and optional previews are not part of that runtime figure. Each plate is far below
800 KB. Final textured art will need a separate budget check.

## Animation contract

One normalized progress value drives both scroll and click:

1. 0–12%: open both leaves and expose the same live aisle.
2. 12–42%: expand the aperture to the viewport; street scales only 1 → 2.2 and fades.
3. 42–100%: walk down the aisle. Near, mid and far shelves scale at different rates
   and disappear in that order. Every layer scales around 50% / 45%.

The seven aisle planes animate **transform and opacity only**. The threshold uses
an inset clip during the push, plus transform and opacity. No geometry reads occur
in the animation loop. Measurements are cached after resize/font loading.

`SelectedMixesWall.tsx` is shared by the live back wall and FeaturedWork's first
viewport. The back wall grows from 1/3 (portrait 1/2.6) to exactly 1. All other aisle
planes end at opacity 0. FeaturedWork overlaps the last pinned viewport, so it
doesn't introduce a second full-screen room when normal scroll resumes.

The WebP back-wall plate is an art-only placeholder for the editable source. The
app replaces it with the shared live wall (no baked text). Its project sleeves are
plain reserved shapes for this review; project-cover design remains next phase.

Cars, flicker, record spin, cat movement and grain pause/hide during entry. Moving
layers receive temporary will-change hints, removed once the timeline settles.

## Live text / art copy

Live: navigation, Pause motion, role tags, entry hint, Selected Mixes and its sleeve
labels. No Come in button has been restored over the opening door.

Locked art copy: Emilio Santamaria; Good ideas. Good grooves.; OPEN; Fresh work.
Recently added!; Have a dig; Hand picked; 24H; LATE. The hero's accessible heading
is Emilio Santamaria; the door is named "Enter Emilio Santamaria’s record store and
explore projects".

## Next delivery

After perspective review: split/re-register the locked street and its seven glow
families, export the final door/frame surroundings at 3× detail, and detail this
same aisle. The new 2560 × 1440 street master still needs its side-bleed registration;
the older street ZIP retains its older dimensions and should not be mistaken for
the new brief's final exports. No new stations or contact/counter designs are included.

## Rebuild this drop

Run `python scripts/build-rough-aisle.py` to regenerate the art and PSD/SVG sources,
then `python scripts/package-aisle-proof.py` for the delivery ZIP including the
animation code and verification notes. Use `npm run build` and
`node scripts/verify-aisle-dolly.mjs` for the integrated motion proof.
