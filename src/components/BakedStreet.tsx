function Plate({ name, className = "" }: { name: string; className?: string }) {
  return <picture className={className}>
    <source media="(max-width: 640px)" srcSet={`/images/store-baked/mobile-${name}.webp`} />
    <img src={`/images/store-baked/desktop-${name}.webp`} alt="" decoding="async" />
  </picture>;
}

export function BakedSky() {
  return <Plate name="sky" className="store-sky-plate" />;
}

export default function BakedStreet() {
  return <div className="store-plates" aria-hidden="true">
    <Plate name="base" className="store-plate-base" />
    <Plate name="glow-red" className="store-glow store-glow--red" />
    <Plate name="glow-blue" className="store-glow store-glow--blue" />
    <Plate name="glow-amber" className="store-glow store-glow--amber" />
  </div>;
}
