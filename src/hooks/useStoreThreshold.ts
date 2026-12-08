import { useEffect, useRef, type RefObject } from "react";
import { entryProgress, projectThreshold, type ThresholdRect } from "@/lib/storeThreshold";
import { AISLE_VP, AISLE_LAYERS, aisleFrame, clamp, dollyFrame, smooth } from "@/lib/storeAisle";

type Options = {
  hero: RefObject<HTMLElement>; portal: RefObject<HTMLDivElement>; content: RefObject<HTMLDivElement>;
  paused: boolean; reducedMotion: boolean; entering: boolean; duration: number;
  onComplete: (focus?: boolean) => void;
};

export function useStoreThreshold({ hero, portal, content, paused, reducedMotion, entering, duration, onComplete }: Options) {
  const progressRef = useRef(0);
  useEffect(() => {
    const root = hero.current, aperture = portal.current, interior = content.current;
    const glass = root?.querySelector<HTMLElement>(".shop-door__glass");
    const stage = root?.querySelector<HTMLElement>(".store-stage");
    const camera = root?.querySelector<HTMLElement>(".store-camera");
    const sky = root?.querySelector<HTMLElement>(".store-sky-plate");
    const panels = root?.querySelector<HTMLElement>(".store-door-panels");
    const light = root?.querySelector<HTMLElement>(".store-entry-light");
    const hint = root?.querySelector<HTMLElement>(".store-cue");
    if (!root || !aperture || !interior || !glass || !stage || !camera || !panels || !light || !hint) return;
    aperture.inert = true;
    const emptyRoom = root.dataset.roomEmpty === "true";
    const layers = AISLE_LAYERS.map(name => [name, interior.querySelector<HTMLElement>(`[data-aisle-layer="${name}"]`)] as const);
    let door: ThresholdRect;
    let viewport = { width: 1, height: 1 };
    let heroTop = 0, scrollDistance = 1, frame = 0, lastTime = 0;
    let disposed = false, measured = false, start: number | null = null;
    let performanceMode = false;
    const motionDisabled = paused || reducedMotion;
    const initial = progressRef.current;
    const setPerformanceMode = (value: boolean) => {
      if (value === performanceMode) return;
      performanceMode = value;
      root.dataset.performanceMode = String(value);
      document.documentElement.classList.toggle("is-entering", value);
      // Only moving surfaces are promoted, and only while movement is active.
      camera.style.willChange = value && !motionDisabled ? "transform, opacity" : "";
      interior.style.willChange = value && !motionDisabled ? "transform" : "";
      panels.style.willChange = value && !motionDisabled ? "transform, opacity" : "";
      for (const [name, layer] of layers) if (layer) layer.style.willChange = value && !motionDisabled && (name === "back-wall" || name.startsWith("shelves-")) ? "transform, opacity" : "";
    };
    const paint = (p: number, crossfade = 0) => {
      progressRef.current = p;
      const f = dollyFrame(emptyRoom ? p * .42 : p);
      const staticEntry = motionDisabled && (crossfade > 0 || entering || p >= 1);
      const fade = p >= 1 ? 1 : crossfade;
      const push = staticEntry ? 1 : f.push;
      const rect = projectThreshold(door, viewport, push);
      const walk = motionDisabled ? (staticEntry ? 1 : 0) : f.walk;
      const scene = aisleFrame(walk, viewport.width <= 640);
      const thresholdActive = String(p > 0 || entering);
      if (root.dataset.thresholdActive !== thresholdActive) root.dataset.thresholdActive = thresholdActive;
      const complete = String(p === 1);
      if (root.dataset.entryComplete !== complete) root.dataset.entryComplete = complete;
      root.dataset.entryProgress = p.toFixed(4);
      root.dataset.aisleProgress = walk.toFixed(4);
      if (camera.inert !== (p >= .42)) camera.inert = p >= .42;
      setPerformanceMode(entering || (p > 0 && p < 1));
      aperture.style.clipPath = `inset(${rect.y}px ${Math.max(0, viewport.width - rect.x - rect.width)}px ${Math.max(0, viewport.height - rect.y - rect.height)}px ${rect.x}px)`;
      aperture.style.opacity = String(staticEntry ? fade : 1);
      interior.style.transform = `translate(${rect.contentX}px, ${rect.contentY}px) scale(${rect.scale})`;
      for (const [name, layer] of layers) if (layer) {
        layer.style.transform = `scale(${scene[name].scale})`;
        layer.style.opacity = String(scene[name].opacity);
      }
      const opacity = staticEntry ? 1 - fade : f.streetOpacity;
      const scale = motionDisabled ? 1 : f.streetScale;
      camera.style.transform = `scale(${scale})`;
      camera.style.opacity = String(opacity);
      if (sky) sky.style.opacity = String(opacity);
      panels.style.transform = `translate(${door.x}px, ${door.y}px) scale(${scale})`;
      panels.style.opacity = String(opacity);
      // Keep this animated custom property off the scene root: inheriting a new
      // value through every street/aisle node forces needless style work.
      panels.style.setProperty("--door-open", String(motionDisabled ? 0 : f.opening));
      light.style.opacity = String(motionDisabled ? 0 : f.lightOpacity);
      hint.style.opacity = String(staticEntry ? 1 - fade : f.hintOpacity);
    };
    const measure = () => {
      // Remove the street transform for this one resize/layout measurement.
      const transform = camera.style.transform;
      camera.style.transform = "none";
      const bounds = glass.getBoundingClientRect(), stageBounds = stage.getBoundingClientRect();
      camera.style.transform = transform;
      // Fractional svh heights otherwise offset the real wall by a fraction of a
      // pixel on portrait screens, changing text rasterization at the handoff.
      root.style.height = `${Math.round(stage.clientHeight * (emptyRoom ? 1.8 : 4.8))}px`;
      heroTop = root.getBoundingClientRect().top + window.scrollY;
      scrollDistance = Math.max(1, root.offsetHeight - stage.clientHeight);
      viewport = { width: stage.clientWidth, height: stage.clientHeight };
      door = { x: bounds.left - stageBounds.left, y: bounds.top - stageBounds.top, width: bounds.width, height: bounds.height };
      interior.style.width = `${viewport.width}px`; interior.style.height = `${viewport.height}px`;
      panels.style.width = `${door.width}px`; panels.style.height = `${door.height}px`;
      camera.style.transformOrigin = `${door.x + door.width / 2}px ${door.y + door.height / 2}px`;
      root.style.setProperty("--door-vp-x", `${door.x + door.width / 2}px`);
      root.style.setProperty("--door-vp-y", `${door.y + door.height * AISLE_VP.y}px`);
      measured = true;
      paint(progressRef.current);
    };
    const update = (now: number) => {
      frame = 0;
      if (!measured) return;
      const raw = (window.scrollY - heroTop) / scrollDistance;
      if (entering || (motionDisabled && raw > .003 && raw < 1 && progressRef.current < 1)) {
        if (start === null) start = now;
        const elapsed = now - start;
        if (motionDisabled) paint(initial, smooth(elapsed / 220));
        else paint(entryProgress(elapsed, duration, initial));
        if (elapsed < (motionDisabled ? 220 : duration)) frame = requestAnimationFrame(update);
        else { paint(1, motionDisabled ? 1 : 0); onComplete(entering); }
      } else {
        const target = clamp(raw);
        const dt = lastTime ? Math.min(64, now - lastTime) : 16;
        const p = target === 1 ? 1 : motionDisabled ? 0 : progressRef.current + (target - progressRef.current) * (1 - Math.exp(-dt / 85));
        const settled = Math.abs(p - target) < .0001;
        paint(settled ? target : p);
        if (!settled) frame = requestAnimationFrame(update);
      }
      lastTime = now;
    };
    const schedule = () => { if (!frame) { lastTime = 0; frame = requestAnimationFrame(update); } };
    const resize = () => { measure(); schedule(); };
    const finish = () => { cancelAnimationFrame(frame); frame = 0; paint(1, motionDisabled ? 1 : 0); setPerformanceMode(false); };
    measure(); schedule();
    document.fonts.ready.then(() => { if (!disposed) resize(); });
    window.addEventListener("resize", resize);
    root.addEventListener("store-entry-finish", finish);
    if (!entering) window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      disposed = true; cancelAnimationFrame(frame); setPerformanceMode(false);
      root.removeEventListener("store-entry-finish", finish);
      window.removeEventListener("resize", resize); window.removeEventListener("scroll", schedule);
    };
  }, [hero, portal, content, paused, reducedMotion, entering, duration, onComplete]);
}
