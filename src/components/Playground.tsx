import { useRef, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import "./PlaygroundBento.css";

const PROJECTS = [
  {
    id: "pg1",
    title: "Gingerbread man Animation",
    desc: "A Blender animation exploring 3D modelling, built for my Computer Graphics class.",
    href: "https://youtu.be/zqK-Sm0fmQ8?si=oe48p1LFaqgHWNql",
    image: "/gingerbanner.png",
    tag: "3D / Animation",
  },
  {
    id: "pg2",
    title: "Startec",
    desc: "A space-sustainability startup concept focused on cleaning up orbital debris.",
    href: "/Startec_Presentation.pdf",
    image: "/startecbanner.png",
    tag: "Concept / Research",
  },
  {
    id: "pg3",
    title: "Arkadia Analytics",
    desc: "UX design for Arkadia's blog, alongside improvements to the wider website.",
    href: "https://www.arkadiaanalytics.com/",
    image: "/arkadia-banner.png",
    tag: "UX / UI",
  },
  {
    id: "pg4",
    title: "Eye-Q",
    desc: "A computer-vision experiment exploring gaze tracking and responsive interactions.",
    href: "https://github.com/watermelelon/face-detection-opencv",
    image: "/eyeqbanner.png",
    tag: "Computer vision",
  },
  {
    id: "pg5",
    title: "Logo Designs",
    desc: "Identity explorations across typography, concepts, and visual styles.",
    href: "https://www.canva.com/design/DAHCHhUPZQ4/NANqbLS2YxGIMfPOc2FbtQ/view?utm_content=DAHCHhUPZQ4&utm_campaign=designshare&utm_medium=link2&utm_source=uniquelinks&utlId=hd5c7990a17",
    image: "/logos-banner.png",
    tag: "Branding",
  },
  {
    id: "pg6",
    title: "Zenda Solution",
    desc: "A startup I co-founded to help businesses automate processes and simplify operations.",
    href: "https://www.zendasolution.com/",
    image: "/zenda-banner.png",
    tag: "Automation",
  },
];

// Colour order: blue, red, yellow / yellow, blue, red (no two neighbours match)
const TONES = ["blue", "red", "yellow", "yellow", "blue", "red"] as const;

export default function Playground() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // The whole board leans slightly toward the cursor (mouse only).
  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--lean-y", `${x * 6}deg`);
    stage.style.setProperty("--lean-x", `${-y * 5}deg`);
  };

  const resetLean = () => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.setProperty("--lean-y", "0deg");
    stage.style.setProperty("--lean-x", "0deg");
  };

  return (
    <section id="playground" className="playground" aria-labelledby="playground-heading">
      <div className="playground__inner">
        <header className="playground__header">
          <h2 id="playground-heading">The Playground</h2>
          <p>Experiments and side projects. Hover or tap a block to open it.</p>
        </header>

        <div
          ref={stageRef}
          className="playground__stage"
          onPointerMove={handleMove}
          onPointerLeave={resetLean}
        >
          <div className="playground__board">
            {PROJECTS.map((project, index) => {
              const expanded =
                hovered === project.id || focused === project.id || selected === project.id;
              return (
                <article
                  key={project.id}
                  className={`block block--${TONES[index]}`}
                  data-expanded={expanded}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHovered(project.id);
                  }}
                  onPointerLeave={() => setHovered(null)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
                  }}
                >
                  {/* Sides of the box. Decorative, they give the block its thickness. */}
                  <i className="block__side block__side--top" aria-hidden="true" />
                  <i className="block__side block__side--right" aria-hidden="true" />
                  <i className="block__side block__side--bottom" aria-hidden="true" />
                  <i className="block__side block__side--left" aria-hidden="true" />

                  <div className="block__front">
                    <div className="block__image">
                      <img
                        src={project.image}
                        alt={`${project.title} preview`}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>

                    <div className="block__footer">
                      <h3>
                        <button
                          className="block__toggle"
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={`playground-info-${project.id}`}
                          onFocus={(event) => {
                            if (event.currentTarget.matches(":focus-visible")) setFocused(project.id);
                          }}
                          onClick={() => setSelected(selected === project.id ? null : project.id)}
                        >
                          <span>{project.title}</span>
                          <Plus size={18} aria-hidden="true" />
                        </button>
                      </h3>

                      <div
                        id={`playground-info-${project.id}`}
                        className="block__info"
                        aria-hidden={!expanded}
                        ref={(node) => {
                          if (node) node.inert = !expanded;
                        }}
                      >
                        <div className="block__info-inner">
                          <p className="block__tag">{project.tag}</p>
                          <p className="block__desc">{project.desc}</p>
                          <a
                            className="block__link"
                            href={project.href}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View project <ArrowUpRight size={16} aria-hidden="true" />
                            <span className="sr-only">: {project.title} (opens in a new tab)</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}