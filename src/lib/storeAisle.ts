/** Shared by the source art, the door glimpse, the dolly, and the arrival wall. */
export const AISLE_VP = { x: .5, y: .45 } as const;
export const AISLE_LIGHT = "#ffe2ae";
export const AISLE_LAYERS = ["floor", "shelves-far", "back-wall", "shelves-mid", "shelves-near", "ceiling", "light-overlay"] as const;
export type AisleLayer = typeof AISLE_LAYERS[number];
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const smooth = (n: number) => { const p = clamp(n); return p * p * (3 - 2 * p); };
const fade = (p: number, from: number, to: number) => 1 - smooth((p - from) / (to - from));

export function aisleFrame(progress: number, portrait: boolean) {
  const p = clamp(progress);
  const endScale = portrait ? 2.6 : 3;
  // A viewport-sized wall starts at 1/endScale and ends at exactly 1:1.
  return {
    "floor": { scale: 1 + p * 2.4, opacity: fade(p, .78, 1) },
    "back-wall": { scale: 1 / endScale + (1 - 1 / endScale) * smooth(p), opacity: 1 },
    "shelves-far": { scale: 1 + p * 2.8, opacity: fade(p, .72, .98) },
    "shelves-mid": { scale: 1 + p * 4.3, opacity: fade(p, .43, .79) },
    "shelves-near": { scale: 1 + p * 4.8 + p * p * 3.2, opacity: fade(p, .2, .57) },
    "ceiling": { scale: 1 + p * 3.4, opacity: fade(p, .55, .94) },
    "light-overlay": { scale: 1, opacity: fade(p, .6, 1) },
  } satisfies Record<AisleLayer, { scale: number; opacity: number }>;
}

/** Three beats of one timeline; scroll and click feed this exact function. */
export function dollyFrame(progress: number) {
  const p = clamp(progress);
  const push = smooth((p - .12) / .3);
  return { opening: smooth(p / .12), push, walk: clamp((p - .42) / .58),
    streetScale: 1 + 1.2 * push, streetOpacity: 1 - smooth(push / .85),
    lightOpacity: push === 0 || push === 1 ? 0 : .58 * Math.sin(Math.PI * push) ** 2,
    hintOpacity: 1 - smooth((p - .32) / .1),
  };
}
