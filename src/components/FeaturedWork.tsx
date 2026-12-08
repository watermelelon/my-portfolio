import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import "./ProjectAccordion.css";

type Project = {
  id: string; title: string; description?: string; href?: string; liveHref?: string;
  image?: string; bg: string; text: string;
};

const PROJECTS: Project[] = [
  {
    id: "01", title: "Musica Universalis",
    href: "https://musica-universalis-lzck.vercel.app/",
    liveHref: "https://musica-universalis-lzck.vercel.app/",
    description:
      "A listening experience I designed and developed entirely for the 2026 NASA Space Apps Challenge. Inspired by the challenge of giving sound to images of Earth, I turned the idea into an immersive experience that invites everyone to explore our planet through sound.",
    image: "/musica-universalis.png",
    bg: "#c3b6db", text: "#191321",
  },
  {
    id: "02", title: "QuitoPrivateTours.com", href: "https://quitoprivatetours.com",
    liveHref: "https://quitoprivatetours.com",
    description:
      "Design and development of a tourism website offering premium experiences in Quito. I created the interface and implemented booking and payment functionality, bringing the journey from discovering a tour to reserving it into one cohesive experience.",
    image: "/quitoprivatetours.png",
    bg: "#b7cdb8", text: "#111411",
  },
  {
    id: "03",
    title: "Coldchain Web Redesign",
    description:
      "I worked with a team to redesign an existing WordPress website in React. The project focused on introducing a product catalog, improving SEO, and laying the groundwork for future Google Ads campaigns with conversion tracking.",
    href: "/projects/coldchain",
    liveHref: "https://www.coldchain.com.ec/",
    image: "/coldchain-work2.png",
    bg:     "#3772ff",
    text:   "#000000",
  },
  {
    id: "04",
    title: "Taxi Automation System",
    description:
      "I was responsible for designing the automation of a taxi dispatch system and integrating it into an existing workflow that used WhatsApp in its daily operations. The project focused on streamlining ride requests and driver assignments.",
    href: "/projects/taxi",
    image: "/taxi.png",
    bg:     "#fdca40",
    text:   "#080708",
  },
  {
    id: "05",
    title: "GSAP Interaction Study",
    description:
      "A GSAP interaction study built by following a tutorial, with every step implemented by me. I used the project to practise timelines, animation sequencing, and scroll-triggered interactions, exploring how motion can shape a website's experience.",
    href: "/projects/mojito",
    liveHref: "https://gsap-cocktails-es.vercel.app/",
    image: "/mojito-work.png",
    bg:     "#df2935",
    text:   "#e6e8e6",
  },
];

export default function FeaturedWork() {
  const [expanded, setExpanded] = useState<string | null>(null);

  return <section id="featured-work" className="project-showcase" aria-labelledby="featured-work-heading">
    <div className="project-showcase__inner">
      <header className="project-showcase__header">
        <div>
          <p className="project-showcase__eyebrow">Selected projects</p>
          <h2 id="featured-work-heading">Featured <em>work.</em></h2>
        </div>
        <span className="project-showcase__count">{String(PROJECTS.length).padStart(2, "0")} projects</span>
      </header>
      <div className="project-showcase__list">
        {PROJECTS.map(project => {
          const open = expanded === project.id;
          const external = project.href?.startsWith("https://");
          const action = <>View project <ArrowUpRight size={17} aria-hidden="true" /></>;
          return <article key={project.id} className="project-row" data-open={open}
            style={{ "--project-color": project.bg, "--project-ink": project.text } as CSSProperties}>
            <div className="project-row__header">
            <h3 className="project-row__heading">
              <button id={`project-toggle-${project.id}`} className={`project-row__toggle${project.liveHref ? " project-row__toggle--with-visit" : ""}`} type="button"
                aria-expanded={open} aria-controls={`project-panel-${project.id}`}
                onClick={() => setExpanded(open ? null : project.id)}>
                <span className="project-row__number">{project.id}</span>
                <span className="project-row__title">{project.title}</span>
                {project.liveHref && <span className="project-row__visit-space" aria-hidden="true" />}
                <span className="project-row__cue" aria-hidden="true">{open ? "Close" : "Explore"}</span>
                <Plus className="project-row__icon" size={22} aria-hidden="true" />
              </button>
            </h3>
            {project.liveHref && <a className="project-row__visit" href={project.liveHref} target="_blank" rel="noopener noreferrer"
              aria-label={`Visit ${project.title} (opens in a new tab)`}>
              Visit project <ArrowUpRight size={14} aria-hidden="true" />
            </a>}
            </div>
            <div id={`project-panel-${project.id}`} role="region" aria-labelledby={`project-toggle-${project.id}`}
              className="project-row__panel" aria-hidden={!open}
              ref={node => { if (node) node.inert = !open; }}>
              <div className="project-row__clip"><div className="project-row__body">
              <div className="project-row__preview">
                {project.image ? <img src={project.image} alt={`${project.title} preview`} loading="lazy" decoding="async" />
                  : <div className="project-row__placeholder" role="img" aria-label={`Placeholder cover for ${project.title}`}>
                    <span aria-hidden="true">{project.id} / Selected work</span>
                    <strong aria-hidden="true">{project.title}</strong>
                    <span className="project-row__placeholder-mark" aria-hidden="true">?</span>
                  </div>}
              </div>
              <div className="project-row__details">
                <p className="project-row__detail-label">Project / {project.id}</p>
                {project.description && <p className="project-row__description">{project.description}</p>}
                {!project.description && <p className="project-row__detail-title">{project.title}</p>}
                {project.href && (external
                  ? <a className="project-row__link" href={project.href} target="_blank" rel="noopener noreferrer">{action}<span className="sr-only"> (opens in a new tab)</span></a>
                  : <Link className="project-row__link" to={project.href}>{action}</Link>)}
              </div>
              </div></div>
            </div>
          </article>;
        })}
      </div>
    </div>
  </section>;
}
