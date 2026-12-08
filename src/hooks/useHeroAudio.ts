import { useEffect, useRef, useState, type RefObject } from "react";
import { HeroBeat, HERO_LOOP_SECONDS } from "@/lib/heroBeat";

export function useHeroAudio(heroRef: RefObject<HTMLElement>, motionPaused: boolean) {
  const audioRef = useRef<{ context: AudioContext; beat: HeroBeat } | null>(null);
  const mounted = useRef(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(!document.hidden);

  useEffect(() => {
    mounted.current = true;
    const hero = heroRef.current;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.15), { threshold: [0, 0.15] });
    if (hero) observer.observe(hero);
    const updateVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      mounted.current = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", updateVisibility);
      audioRef.current?.beat.dispose();
      void audioRef.current?.context.close().catch(() => {});
      audioRef.current = null;
    };
  }, [heroRef]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!soundEnabled || motionPaused || !inView || !pageVisible) {
      audio.beat.stop();
      return;
    }

    let cancelled = false;
    void audio.context.resume().then(() => {
      if (cancelled) return;
      // Read the live CSS animation clock, including the entrance delay.
      // Resuming sound therefore joins the current wave rather than restarting it.
      const wave = heroRef.current?.querySelector(".portfolio-intro__wave");
      const animation = wave?.getAnimations()[0];
      const timing = animation?.effect?.getTiming();
      const elapsed = typeof animation?.currentTime === "number" ? animation.currentTime - (timing?.delay ?? 0) : 0;
      audio.beat.start((elapsed / 1000) % HERO_LOOP_SECONDS);
    }).catch(() => {
      if (cancelled) return;
      setSoundEnabled(false);
      setError("Sound couldn’t start. Try again.");
    });

    return () => {
      cancelled = true;
      audio.beat.stop();
    };
  }, [soundEnabled, motionPaused, inView, pageVisible, heroRef]);

  const toggleSound = async () => {
    if (starting) return;
    if (soundEnabled) {
      audioRef.current?.beat.stop();
      setSoundEnabled(false);
      return;
    }

    setStarting(true);
    setError("");
    try {
      // Create/resume the audio context inside the visitor's click gesture.
      if (!audioRef.current) {
        const context = new AudioContext();
        audioRef.current = { context, beat: new HeroBeat(context) };
      }
      await audioRef.current.context.resume();
      if (mounted.current) setSoundEnabled(true);
    } catch {
      if (mounted.current) setError("Sound couldn’t start. Try again.");
    } finally {
      if (mounted.current) setStarting(false);
    }
  };

  return { soundEnabled, starting, error, toggleSound };
}
