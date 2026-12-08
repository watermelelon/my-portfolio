export type ThresholdRect = { x: number; y: number; width: number; height: number };

const ease = (value: number) => value * value * (3 - 2 * value);

/** Click playback traverses the same full timeline as scroll. */
export function entryProgress(elapsedMs: number, durationMs: number, initial = 0) {
  const reveal = Math.max(0, Math.min(1, elapsedMs / durationMs));
  return initial + (1 - initial) * ease(reveal);
}

export function entryLightOpacity(progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  return .8 * (p < .68 ? ease(p / .68) : 1 - ease((p - .68) / .32));
}

/** Cover the aperture with a live room layer, ending at 1:1 viewport scale. */
export function projectThreshold(door: ThresholdRect, viewport: { width: number; height: number }, progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const x = door.x * (1 - p);
  const y = door.y * (1 - p);
  const width = door.width + (viewport.width - door.width) * p;
  const height = door.height + (viewport.height - door.height) * p;
  const scale = Math.min(1, Math.max(width / viewport.width, height / viewport.height));
  return { x, y, width, height, scale,
    contentX: x + (width - viewport.width * scale) / 2,
    contentY: y + (height - viewport.height * scale) / 2,
    streetScale: 1,
  };
}
