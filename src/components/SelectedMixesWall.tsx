import { portfolioRecords } from "@/data/portfolioRecords";

/** Same composition on both sides of the handoff. Sleeves are phase-one placeholders. */
export default function SelectedMixesWall({ interactive = false }: { interactive?: boolean }) {
  const title = <>Selected <em>Mixes</em></>;
  return <div className="aisle-arrival-wall">
    <div className="aisle-arrival-wall__content">
      <p className="aisle-arrival-wall__eyebrow">Inside the store / The collection</p>
      {interactive ? <h2 id="work-heading">{title}</h2> : <p className="aisle-arrival-wall__title">{title}</p>}
      <p className="aisle-arrival-wall__intro">A few things I’ve made. Pick a sleeve and take a closer look.</p>
      <div className="aisle-arrival-wall__sleeves">
        {portfolioRecords.map((project) => {
          const sleeve = <><span className="aisle-arrival-wall__placeholder"><i /><b>{project.id}</b></span><span className="aisle-arrival-wall__caption">{project.title}</span></>;
          return interactive ? <a key={project.id} href={`#work-title-${project.id}`} aria-label={`Browse ${project.title}`}>{sleeve}</a> : <div key={project.id}>{sleeve}</div>;
        })}
      </div>
      <p className="aisle-arrival-wall__note">The collection continues below <span aria-hidden="true">↓</span></p>
    </div>
  </div>;
}
