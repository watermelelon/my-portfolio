import { Github, Linkedin, Mail } from 'lucide-react';
import BlueBallEyes from './BlueBallEyes';
import { useEffect, useRef } from 'react';

const Footer = () => {
  const peekRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const peek = peekRef.current;
    if (!peek) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => { peek.dataset.popReady = String(!preference.matches); };
    updateMotion();
    const observer = new IntersectionObserver(([entry]) => {
      peek.dataset.popped = String(entry.isIntersecting);
    }, { threshold: .12 });
    observer.observe(peek);
    preference.addEventListener('change', updateMotion);
    return () => {
      observer.disconnect(); preference.removeEventListener('change', updateMotion);
      delete peek.dataset.popReady; delete peek.dataset.popped;
    };
  }, []);
  return (
    <footer className="bg-black border-t border-white/10 text-white">

      <div ref={peekRef} className="footer-ball-peek" aria-hidden="true">
        <div className="footer-blue-ball"><BlueBallEyes /></div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10">

        <div className="flex flex-col md:flex-row items-center justify-between gap-6">

          {/* LEFT */}
          <div className="text-center md:text-left">
            <p className="text-sm text-white/70">
              Emilio Santamaria
            </p>
            <p className="text-xs text-white/40 mt-1">
              Computer Scientist · Creative Technologist
            </p>
          </div>

          {/* RIGHT ICONS */}
          <div className="flex items-center gap-4">

            <a
              href="https://github.com/watermelelon"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-white/10 rounded-md hover:border-white hover:bg-white hover:text-black transition"
            >
              <Github size={18} />
            </a>

            <a
              href="https://linkedin.com/in/esantama"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 border border-white/10 rounded-md hover:border-white hover:bg-white hover:text-black transition"
            >
              <Linkedin size={18} />
            </a>

            <a
              href="mailto:emiliodaniel02@hotmail.com"
              className="p-2 border border-white/10 rounded-md hover:border-white hover:bg-white hover:text-black transition"
            >
              <Mail size={18} />
            </a>

          </div>
        </div>

        {/* BOTTOM */}
        <div className="mt-8 pt-6 border-t border-white/10 text-center text-xs text-white/40">
          © {new Date().getFullYear()} Emilio Santamaria · Built & Designed by Me using ReactBits and Aceternity UI
        </div>

      </div>
    </footer>
  );
};

export default Footer;
