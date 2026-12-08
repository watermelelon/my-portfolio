import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import AfterHoursSign from "./AfterHoursSign";
import StoreRoomFrame from "./StoreRoomFrame";
import BakedStreet, { BakedSky } from "./BakedStreet";
import { useStoreThreshold } from "@/hooks/useStoreThreshold";
import { useStoreQuality } from "@/hooks/useStoreQuality";
import "./RecordStoreHero.css";
import "./StoreFraming.css";
import "./StoreDolly.css";

export default function RecordStoreHero({ paused = false, graybox = false, guides = false }: { paused?: boolean; graybox?: boolean; guides?: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const interiorRef = useRef<HTMLDivElement>(null);
  const entryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [active, setActive] = useState(true);
  const [entering, setEntering] = useState(false);
  const [returning, setReturning] = useState(false);
  const quality = useStoreQuality();
  const warmPromise = useRef<Promise<void> | null>(null);
  const warmUp = useCallback(() => {
    if (!warmPromise.current) {
      const images = [...(heroRef.current?.querySelectorAll<HTMLImageElement>(".shop-door img, .store-live-portal img") ?? []), ...document.querySelectorAll<HTMLImageElement>(".work-room-arrival img")];
      warmPromise.current = Promise.all(images.map((image) => image.decode().catch(() => undefined))).then(() => undefined);
    }
    return warmPromise.current;
  }, []);

  useEffect(() => {
    const idle = window.requestIdleCallback?.(() => { void warmUp(); }, { timeout: 1600 });
    const timer = idle === undefined ? window.setTimeout(() => { void warmUp(); }, 600) : undefined;
    return () => { if (idle !== undefined) window.cancelIdleCallback(idle); if (timer !== undefined) clearTimeout(timer); };
  }, [warmUp]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    try { setReturning(sessionStorage.getItem("emilio-store-visited") === "true"); } catch { /* Storage is optional. */ }
    return () => { preference.removeEventListener("change", update); if (entryTimer.current) clearTimeout(entryTimer.current); };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let visible = true;
    const update = () => setActive(visible && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(hero);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  const finishEntry = useCallback((focus = true) => {
    heroRef.current?.dispatchEvent(new Event("store-entry-finish"));
    if (entryTimer.current) clearTimeout(entryTimer.current);
    entryTimer.current = null;
    setEntering(false);
    const collection = document.getElementById("store-interior");
    if (!collection) return;
    try { sessionStorage.setItem("emilio-store-visited", "true"); } catch { /* Native navigation works without storage. */ }
    setReturning(true);
    collection.scrollIntoView({ behavior: "instant", block: "start" });
    if (focus) collection.focus({ preventScroll: true });
    window.history.replaceState(null, "", "#store-interior");
  }, []);

  useStoreThreshold({ hero: heroRef, portal: portalRef, content: interiorRef, paused, reducedMotion, entering, duration: returning ? 1050 : 1500, onComplete: finishEntry });

  useEffect(() => {
    if (!entering) return;
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") finishEntry(); };
    const leaveViaLink = (event: globalThis.MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a") && !event.target.closest(".shop-door")) {
        if (entryTimer.current) clearTimeout(entryTimer.current);
        entryTimer.current = null; setEntering(false);
      }
    };
    window.addEventListener("keydown", keydown);
    document.addEventListener("click", leaveViaLink);
    return () => { window.removeEventListener("keydown", keydown); document.removeEventListener("click", leaveViaLink); };
  }, [entering, finishEntry, paused, reducedMotion]);

  const enterStore = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !document.getElementById("store-interior")) return;
    event.preventDefault();
    if (entering) return;
    void warmUp();
    setEntering(true);
    // The shared animation completes the handoff; this bounds recovery if frames stall.
    entryTimer.current = setTimeout(finishEntry, (reducedMotion || paused) ? 500 : returning ? 1400 : 1900);
  };


  return <section ref={heroRef} className="record-store" aria-labelledby="store-name" data-room-empty="true"
    data-motion-paused={paused || reducedMotion || !active} data-entering={entering} data-returning={returning} data-quality={quality}>
    <div className="store-stage">
      {!graybox && <BakedSky />}
      <div className="store-camera">
        <div className="store-street">
          {!graybox && <BakedStreet />}
          <div className="vinyl-shop">
            <div className="shop-sign"><h1 id="store-name" aria-label="Emilio Santamaria">{graybox ? <span className="store-gray-sign">Emilio Santamaria</span> : <AfterHoursSign />}</h1></div>
            <div className="shop-role-signs" aria-label="What I do"><span>Creative Technologist</span><span>Software Engineer</span><span>Research Enthusiast</span></div>
            <div className="vinyl-shop__front">
              <span aria-hidden="true" />
              <div className="shop-entry">
                <a className="shop-door" href="#store-interior" onClick={enterStore} onPointerEnter={() => { void warmUp(); }} onFocus={() => { void warmUp(); }}
                  aria-label="Enter Emilio Santamaria’s record store and explore projects" aria-describedby="shop-entry-hint">
                  <span className="shop-door__glass" aria-hidden="true" />
                </a>
                <span className="shop-entry__step" aria-hidden="true" />
              </div>
              <span aria-hidden="true" />
            </div>
            {!graybox && <div className="shop-cat" aria-hidden="true"><div className="shop-cat__gaze"><i className="shop-cat__eye" /><i className="shop-cat__eye" /></div><span /></div>}
          </div>
        </div>
      </div>
      <div ref={portalRef} className="store-live-portal" aria-hidden="true">
        <div ref={interiorRef} className="store-live-portal__content"><StoreRoomFrame guides={guides} /></div>
        <span className="store-entry-light" />
      </div>
      <div className="store-door-panels" aria-hidden="true">
        <span className="store-door-leaf store-door-leaf--left" data-layer="door-leaf-left"><img src="/images/store-aisle/rough/door-leaf-left.svg" alt="" /></span>
        <span className="store-door-leaf store-door-leaf--right" data-layer="door-leaf-right"><img src="/images/store-aisle/rough/door-leaf-right.svg" alt="" /></span>
      </div>
      {!graybox && <div className="store-foreground" aria-hidden="true"><div className="street-car street-car--wagon"><img src="/images/store-baked/foreground-wagon.webp" alt="" /><span className="street-car__glass" /></div><div className="street-car street-car--sedan"><img src="/images/store-baked/foreground-sedan.webp" alt="" /><span className="street-car__glass" /></div></div>}
      {!graybox && <div className="store-grain" aria-hidden="true" />}
      <div className="store-cue"><p id="shop-entry-hint" className="store-hint">Step inside, or scroll to explore.</p></div>
    </div>
    {entering && <div className="store-entry-transition"><p role="status">Stepping inside…</p><button type="button" onClick={() => finishEntry()}>Skip transition <span aria-hidden="true">Esc</span></button></div>}
  </section>;
}
