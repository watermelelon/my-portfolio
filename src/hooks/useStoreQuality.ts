import { useEffect, useState } from "react";

/** A short, bounded frame probe. It runs once while the page is visible. */
export function useStoreQuality() {
  const [quality, setQuality] = useState<"full" | "low">("full");
  useEffect(() => {
    let frame = 0;
    let first = 0;
    let previous = 0;
    const samples: number[] = [];
    const probe = (now: number) => {
      if (document.hidden) { first = previous = 0; samples.length = 0; frame = requestAnimationFrame(probe); return; }
      if (!first) first = now;
      if (previous && now - first > 150) samples.push(now - previous);
      previous = now;
      if (now - first < 1100) { frame = requestAnimationFrame(probe); return; }
      const sorted = samples.sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)] ?? 100;
      const slow = samples.filter((gap) => gap > 34).length / Math.max(1, samples.length);
      if (median > 24 || slow > .2) setQuality("low");
    };
    frame = requestAnimationFrame(probe);
    return () => cancelAnimationFrame(frame);
  }, []);
  return quality;
}
