# Drop 1 verification

This is the flat-color perspective proof, not the final art delivery.

## Results

- Production build and TypeScript checks pass. Vite retains the existing chunk-size,
  sourcemap and stale Browserslist warnings.
- 11 projection/timeline tests pass.
- Chrome checks pass at 1440×900, 390×844, 320×740 and 844×390: six positions along
  the walk, reverse scroll, one live aisle, two separate leaves, no missing art,
  no horizontal overflow, entry-time car suppression, and exact final scale.
- Keyboard Enter uses the same three beats, approximately 1.5 seconds; Escape lands
  immediately. Pause/reduced motion crossfades to the final wall without scaling.
- Desktop and portrait final-frame screenshots match their real section underlays
  with **zero RGB pixel difference**. The section height is rounded to avoid a
  fractional svh handoff offset on portrait screens.

`checks.json` contains the browser results. The `*-arrival-underlay.png` captures
hide the hero so the actual Selected Mixes section underneath can be compared.

## Performance measurement

Headless Chrome 157, 1440×900, 4× CPU throttling, 2.4-second click capture:

| Metric | First aisle pass | Optimized pass |
| --- | --- | --- |
| Median frame | 16.7 ms | 16.7 ms |
| p95 frame | 33.4 ms | 17.2 ms |
| Longest frame | 150 ms | 133.3 ms |
| Frames over 50 ms | 4 | 3 |

The trace exposed scene-wide style invalidation from the animated door custom
property. It now lives only on the door panels; unchanged state attributes and
inert values are no longer written every frame. Some entry/handoff long frames
remain, so this is not a claim of uninterrupted 60 fps. Physical Android hardware
has not been tested. Final art needs another budget and performance pass.

Raw traces and summaries live in `../store-performance/aisle-perspective-proof/`
and `../store-performance/aisle-perspective-optimized/`. Trace event durations
overlap across nested calls/threads and are not exclusive CPU totals.

## Delivery

`public/images/store-aisle/aisle-perspective-proof.zip` includes the desktop and
portrait PSD/SVG sources, aligned alpha WebPs, guides, closed vector door leaves,
manifest, and the drop guide. Runtime plate weight: 180,584 bytes across both
formats; largest plate: 61,428 bytes. Editable PSDs are lossless source files and
are excluded from the runtime budget.
