import { useRef, useEffect, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import BlueBallEyes from "./BlueBallEyes";


export default function IntroAnimation() {
  const containerRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const eyesRef = useRef<HTMLSpanElement>(null);
  const circlesRef = useRef<(HTMLDivElement | null)[]>([]);
  const cursorGlowRef = useRef<HTMLDivElement>(null);
  
  const leftFooterRef = useRef<HTMLDivElement>(null);
  const rightFooterRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const topInfoRef = useRef<HTMLDivElement>(null);

  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Guayaquil',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setCurrentTime(formatter.format(new Date()));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  useGSAP(() => {
    const ball = ballRef.current;
    if (!ball) return;

    // 1. Initial State
    gsap.set(".intro-text-letter", { opacity: 0, y: 50 });
    gsap.set(".intro-text-sub", { opacity: 0 });
    gsap.set(scrollCueRef.current, { opacity: 0 });
    gsap.set(topInfoRef.current, { opacity: 0 });
    gsap.set(ball, { scale: 0, opacity: 0, borderRadius: "50%" });
    gsap.set(eyesRef.current, { autoAlpha: 0 });

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    circlesRef.current.forEach((circle) => {
      if (!circle) return;
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.max(vw, vh) * (0.8 + Math.random());
      
      gsap.set(circle, {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        scale: Math.random() > 0.8 ? Math.random() * 15 + 5 : Math.random() * 3 + 0.5,
        opacity: 0,
      });
    });

    const master = gsap.timeline();

    let ballX = 0;
    let ballY = 0;
    
    if (ballRef.current && ballRef.current.parentElement) {
      const ballRect = ballRef.current.parentElement.getBoundingClientRect();
      ballX = ballRect.left + ballRect.width / 2 - vw / 2 - 30; // Shift slightly left as requested
      ballY = ballRect.top + ballRect.height / 2 - vh / 2;
    }

    master.to(circlesRef.current, {
      opacity: Math.random() * 0.5 + 0.5,
      duration: 0.1,
      stagger: 0.01,
    })
    .to(circlesRef.current, {
      x: ballX,
      y: ballY,
      scale: 0.1,
      duration: 2.2,
      ease: "power4.in",
      stagger: 0.015,
    }, "<")
    .to(circlesRef.current, {
      opacity: 0,
      duration: 0.1,
    }, "-=0.1");

    master.to(ball, {
      scale: 1,
      opacity: 1,
      duration: 0.8,
      ease: "elastic.out(1, 0.5)",
    });

    master.to(eyesRef.current, {
      autoAlpha: 1,
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : .3,
      ease: "power2.out",
    });

    master.to(".intro-text-letter", {
      opacity: 1,
      y: 0,
      duration: 0.8,
      stagger: 0.04,
      ease: "power3.out",
    }, "-=0.4")
    .to(".intro-text-sub", {
      opacity: 1,
      duration: 1.2,
      ease: "power2.out",
    }, "-=0.2")
    .to(topInfoRef.current, {
      opacity: 1,
      duration: 1,
      ease: "power2.out",
    }, "<")
    .to(scrollCueRef.current, {
      opacity: 0.6,
      duration: 1,
      ease: "power2.out"
    }, "<");

    // Random Letter Flips
    const flipInterval = setInterval(() => {
      const letters = document.querySelectorAll(".intro-text-letter");
      if (letters.length > 0) {
        const randomIdx = Math.floor(Math.random() * letters.length);
        gsap.to(letters[randomIdx], {
          rotateY: "+=360",
          duration: 0.8,
          ease: "back.out(1.5)",
        });
      }
    }, 2500);

    // Local coordinates and clipping keep the marquee inside the hero.
    const hero = containerRef.current;
    const cursor = cursorGlowRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hideGlow = () => {
      if (cursor) { gsap.killTweensOf(cursor); gsap.set(cursor, { autoAlpha: 0 }); }
    };
    const moveGlow = (event: MouseEvent) => {
      if (!hero || !cursor || !finePointer.matches || reducedMotion.matches) return;
      const rect = hero.getBoundingClientRect();
      gsap.to(cursor, {
        x: event.clientX - rect.left, y: event.clientY - rect.top,
        autoAlpha: 1, duration: .12, ease: "power2.out", overwrite: "auto",
      });
    };
    hideGlow();
    hero?.addEventListener("mousemove", moveGlow);
    hero?.addEventListener("mouseleave", hideGlow);
    window.addEventListener("scroll", hideGlow, { passive: true });
    window.addEventListener("blur", hideGlow);
    return () => {
      hero?.removeEventListener("mousemove", moveGlow);
      hero?.removeEventListener("mouseleave", hideGlow);
      window.removeEventListener("scroll", hideGlow);
      window.removeEventListener("blur", hideGlow);
      clearInterval(flipInterval);
    };

  }, { scope: containerRef });

  const handleLetterHover = (e: React.MouseEvent<HTMLSpanElement>) => {
    gsap.to(e.currentTarget, {
      rotateY: "+=360",
      duration: 0.8,
      ease: "back.out(1.5)",
    });
  };

  const renderLetters = (word: string, className: string) => {
    return word.split("").map((char, i) => (
      <span
        key={i}
        onMouseEnter={handleLetterHover}
        className={`intro-text-letter ${className} inline-block transition-colors cursor-default relative z-30`}
        style={{ transformStyle: "preserve-3d" }}
      >
        {char}
      </span>
    ));
  };

  return (
    <section 
      ref={containerRef} 
      className="relative w-full h-screen bg-[#080708] flex flex-col items-center justify-center overflow-hidden font-sans text-[#e6e8e6]"
    >
      <style>{`
        @keyframes scrollLine {
          0% { transform: scaleY(0); transform-origin: top; }
          50% { transform: scaleY(1); transform-origin: top; }
          50.1% { transform: scaleY(1); transform-origin: bottom; }
          100% { transform: scaleY(0); transform-origin: bottom; }
        }
      `}</style>

      {/* Top Info Section */}
      <div ref={topInfoRef} className="absolute top-8 left-6 md:left-12 flex flex-col gap-1 z-20 text-[#e6e8e6]/70 text-[9px] md:text-xs font-semibold tracking-[0.2em] uppercase">
        <div className="flex gap-1 md:gap-2 items-center flex-wrap">
          <span>QUITO, EC |</span>
          <span>EST (GMT-5) |</span>
          <span>{currentTime || "12:00:00 AM"}</span>
        </div>
      </div>

      {/* Scattered condensing circles container */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        {Array.from({ length: 40 }).map((_, i) => (
          <div
            key={i}
            ref={(el) => (circlesRef.current[i] = el)}
            className="absolute w-6 h-6 bg-[#3772ff] rounded-full opacity-0"
          />
        ))}
      </div>

      <div className="relative z-20 flex flex-col items-center text-[13vw] md:text-[14vw] lg:text-[12vw] font-extrabold tracking-normal leading-[0.85] uppercase perspective-[1000px]">
        
        {/* Top Line: Emili[O] */}
        <div className="flex items-center">
          {renderLetters("EMILI", "intro-text-emili relative z-30")}
          
          <div className="relative flex items-center justify-center w-[0.8em] h-[0.8em] ml-2 perspective-none">
            <div 
              ref={ballRef} 
              className="absolute w-full h-full bg-[#3772ff] rounded-full shadow-[0_10px_30px_rgba(55,114,255,0.2)] z-40"
              aria-hidden="true"
            ><span ref={eyesRef} className="hero-ball-eyes"><BlueBallEyes /></span></div>
          </div>
        </div>

        {/* Bottom Line: SANTAMARIA */}
        <div className="flex items-center pl-4 md:pl-12 text-[#e6e8e6]">
          {renderLetters("SANTAMARIA", "intro-text-santamaria")}
        </div>

      </div>

      {/* Footer Text */}
      <div className="absolute bottom-6 md:bottom-10 w-full flex flex-col md:flex-row justify-between items-center px-6 md:px-10 text-[10px] md:text-lg font-medium intro-text-sub text-gray-500 gap-2 md:gap-4 z-20 overflow-hidden text-center md:text-left">
        <div ref={leftFooterRef} className="uppercase tracking-widest text-[#3772ff] whitespace-nowrap">Designer & Developer</div>
        <div ref={rightFooterRef} className="whitespace-nowrap">Making playful ideas into real interfaces.</div>
      </div>

      {/* Scroll & Hover Indicator */}
      <div ref={scrollCueRef} className="absolute bottom-8 flex flex-col items-center gap-2 z-20 text-[#e6e8e6]">
        <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-center leading-relaxed">
          Hover letters to interact <br/> or scroll to explore
        </span>
        <div className="w-[1px] h-[40px] bg-[#e6e8e6]/30 overflow-hidden mt-2">
          <div className="w-full h-full bg-[#3772ff] animate-[scrollLine_2s_ease-in-out_infinite]" />
        </div>
      </div>
      
      {/* Interactive Cursor Marquee */}
      <div 
        ref={cursorGlowRef} 
        className="hero-cursor-marquee hidden md:block pointer-events-none absolute top-0 left-0 z-[9999]"
        aria-hidden="true"
      >
        <div className="absolute top-4 left-4 w-32 h-7 bg-white text-[#080708] rounded-none flex items-center overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.2)]">
          <div className="animate-marquee whitespace-nowrap text-[9px] md:text-[10px] font-extrabold tracking-tight flex items-center gap-1 w-max px-2">
            <span>HELLO</span>
            <span>HOLA</span>
            <span>CIAO</span>
            <span>BONJOUR</span>
            <span>NAMASTE</span>
            <span>HELLO</span>
            <span>HOLA</span>
            <span>CIAO</span>
            <span>BONJOUR</span>
            <span>NAMASTE</span>
          </div>
        </div>
      </div>
    </section>
  );
}
