# Store entry performance review

Measured the production Vite build in an isolated Chrome 157 session on Windows, at 1440 × 900 with **4× CPU throttling**. Each capture records 2.4 seconds around a real pointer click on the door, including entry and arrival. The saved JSON traces can be opened in Chrome DevTools Performance.

| Frame interval | Original DOM scene | Locked layout / staged entry |
| --- | ---: | ---: |
| Median | 16.7 ms | 16.7 ms |
| 95th percentile | 316.6 ms | 16.8 ms |
| Worst | 616.7 ms | 66.7 ms |
| Intervals over 50 ms | 7 | 2 |
| Arrived and focused collection | Yes | Yes |

The original trace contained substantial layout/style work and long script calls; it did not support attributing the entire hitch to grain alone. In the locked transition, longest layout/style event is 23.01 ms (original 135.19 ms); longest script event is 48.41 ms (original 162.42 ms). Paint/raster event durations also declined. These event categories include nested and cross-thread activity: do not add them together as exclusive CPU totals. The two >50ms intervals remain visible in the trace; a 16.8ms p95 is not a guarantee of 60fps on every frame or on Android hardware.

Changes that address that evidence:

- Bake textured architecture, props, sky, sign filters and wide glow into small WebP layers. The live hero has 64 elements after removing the floating door label, including cat eyes and masked car-window reflections, and no CSS filters.
- Cache scroll geometry on resize/font readiness. Avoid per-frame root CSS-variable changes that invalidate the entire scene.
- Leave the street at its native scale and fade it while a clipped, predecoded interior layer expands to the viewport. The interior pixels never scale above 1:1.
- During entry, hide grain and cars, pause ambient loops and fade the three light plates. Promote only the four moving layers, then clear those hints.
- Mount the arrival illustration up front and decode on idle, door hover or focus. A short initial frame probe quietly removes optional detail if frames are slow.

Files:

- `baseline/trace.json` and `baseline/summary.json`: original scene.
- `final/trace.json` and `final/summary.json`: initial baked lighting/performance build.
- `neon-refinement/trace.json` and `neon-refinement/summary.json`: latest neon vinyl O, cat eyes, complete car rooflines and stronger saturation. Entry p95 remains 16.8 ms in this observation.
- `surface-lighting/trace.json` and `surface-lighting/summary.json`: painted roof/masonry/cat light, feathered matched lamp pools, extended wet foreground, organic trees, warm cars with moving glass reflections, single-line role labels, clearer r/i lettering and the primary Browse work control. Entry p95 is 16.8 ms; worst frame 49.9 ms, with zero intervals above 50 ms in this capture.
- `locked-transition/trace.json` and `locked-transition/summary.json`: locked larger shop, 30% dimmer car reflections, 16px guidance, unobstructed panel, varied neighbors and staged opening/light/room handoff. P95 is 16.8 ms; worst interval 66.7 ms, with two intervals over 50 ms. This is a desktop headless observation at 4x CPU, not physical Android performance.
- `../store-transition/graybox-checks.json` and `art-checks.json`: the same rectangle/art engine opens the panel before revealing the room, reaches a measured ~80% light peak, clears the light for the full-size arrival, supports scrolling and reduced motion, and returns faster on a subsequent visit. The gray-box capture landed in about 1.18 seconds; art in about 1.44 seconds including screenshot overhead. Returning visits measured about 0.44–0.45 seconds.
- `../store-review/signage-checks.json`: labels fit without wrapping at 1440, 1280, 390 and 320 pixels; equal board heights, and the hint sits 14–37 pixels below the door. The mobile boards stack, and Browse work remains inside Menu on mobile.
- `../store-review/checks.json`: desktop, portrait, keyboard, Pause motion, reduced-motion and scroll-reset checks.
- `../store-review/desktop.png`, `mobile.png`, `mobile-menu.png`, `landscape.png`: actual browser captures.
- `../store-review/car-wagon-900.png`, `car-sedan-900.png`, `car-wagon-390.png`: isolated frozen car frames for checking the full roof edge. Other cars are hidden only for these QA images.
- `../store-review/cat-detail.png`: close capture of the live green eyes. Browser checks sample left/right glances and closed/open blink transforms, then verify pause/reduced-motion behavior.

This is a controlled before/after observation, not a guarantee of 60 fps. Chrome's desktop headless compositor, local fonts/network, tracing overhead and CPU throttling differ from a physical mid-range Android phone. Portrait/mobile behavior was emulated and checked; physical Android performance remains unverified.
