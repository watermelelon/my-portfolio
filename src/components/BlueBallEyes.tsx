import { useEffect, useRef } from "react";
import "./BlueBallEyes.css";

export default function BlueBallEyes() {
  const faceRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const face = faceRef.current;
    if (!face) return;
    const eyes = [...face.querySelectorAll<HTMLElement>("i")];
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false, frame = 0;
    let pointer: { x: number; y: number } | null = null;
    const reset = () => {
      pointer = null;
      cancelAnimationFrame(frame); frame = 0;
      eyes.forEach(eye => { (eye.firstElementChild as HTMLElement).style.transform = "translate(0px, 0px)"; });
    };
    const paint = () => {
      frame = 0;
      if (!pointer || !visible || document.hidden || preference.matches) return;
      // Read the two eye positions together before writing any pupil transforms.
      const targets = eyes.map(eye => {
        const r = eye.getBoundingClientRect();
        const dx = pointer!.x - r.left - r.width / 2, dy = pointer!.y - r.top - r.height / 2;
        const distance = Math.hypot(dx, dy);
        const travel = Math.min(r.width * .2, distance * .07);
        return { pupil: eye.firstElementChild as HTMLElement, x: distance ? dx / distance * travel : 0, y: distance ? dy / distance * travel : 0 };
      });
      targets.forEach(({pupil,x,y}) => { pupil.style.transform = `translate(${x}px, ${y}px)`; });
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || preference.matches || !visible || document.hidden) return;
      pointer = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const updateMotion = () => {
      face.dataset.active = String(visible && !document.hidden && !preference.matches);
      if (document.hidden || preference.matches || !visible) reset();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateMotion(); });
    observer.observe(face);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("mouseleave", reset);
    document.addEventListener("visibilitychange", updateMotion);
    preference.addEventListener("change", updateMotion);
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move); window.removeEventListener("blur", reset);
      document.removeEventListener("mouseleave", reset); document.removeEventListener("visibilitychange", updateMotion);
      preference.removeEventListener("change", updateMotion);
    };
  }, []);
  return <span ref={faceRef} className="blue-ball-eyes" data-active="false" aria-hidden="true"><i><span /></i><i><span /></i></span>;
}
