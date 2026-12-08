import { ArrowUpRight, Pause, Play } from "lucide-react";
import StaggeredMenu from "./StaggeredMenu";

export default function StoreNavigation({ paused, onToggleMotion }: { paused: boolean; onToggleMotion: () => void }) {
  return <StaggeredMenu className="store-navigation" position="right" isFixed displayItemNumbering={false}
    menuButtonColor="#f5e8cc" openMenuButtonColor="#f5e8cc" accentColor="#d2b46d" colors={["#57634e", "#17251f"]}
    headerContent={<>
      <button type="button" onClick={onToggleMotion} aria-pressed={paused} className="store-motion-control">
        {paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <a className="store-control-secondary store-control-primary" href="#store-interior">Enter store</a>
      <a className="store-control-secondary" href="/resume.pdf" target="_blank" rel="noopener noreferrer">Résumé <ArrowUpRight size={12} aria-hidden="true" /><span className="sr-only"> (PDF, opens in a new tab)</span></a>
    </>}
    items={[
      { label: "Inside the store", ariaLabel: "Inside the store", link: "#store-interior" },
      { label: "Résumé", ariaLabel: "Résumé PDF", link: "/resume.pdf" },
    ]} />;
}
