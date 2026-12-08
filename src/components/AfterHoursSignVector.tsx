import { useId } from "react";
import { afterHoursTubes } from "@/data/afterHoursNeon";

/** The approved sketch, drawn as tube centerlines; no font or bitmap dependency. */
export default function AfterHoursSign() {
  const prefix = `after-hours-${useId().replace(/:/g, "")}`;
  return <svg className="after-hours-sign" viewBox="40 30 1320 435" aria-hidden="true" focusable="false">
    <defs>
      <filter id={`${prefix}-bloom`} filterUnits="userSpaceOnUse" x="-120" y="-120" width="1640" height="800"><feGaussianBlur stdDeviation="24" /></filter>
      <filter id={`${prefix}-halo`} filterUnits="userSpaceOnUse" x="-100" y="-100" width="1600" height="760"><feGaussianBlur stdDeviation="9" /></filter>
      <filter id={`${prefix}-near`} filterUnits="userSpaceOnUse" x="-100" y="-100" width="1600" height="760"><feGaussianBlur stdDeviation="3" /></filter>
      <radialGradient id={`${prefix}-wash`}><stop stopColor="#b53824" stopOpacity=".3" /><stop offset="1" stopColor="#111c22" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${prefix}-reflection`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffbe9d" stopOpacity=".06" /><stop offset=".45" stopColor="#ed634a" stopOpacity=".12" /><stop offset="1" stopColor="#142028" stopOpacity="0" /></linearGradient>
    </defs>
    <rect x="40" y="30" width="1320" height="435" rx="9" fill="#162126" stroke="#3b4946" strokeWidth="2" />
    <rect x="48" y="38" width="1304" height="419" rx="5" fill={`url(#${prefix}-wash)`} stroke="#27332f" />
    <path d="M60 355 630 42h230L310 455H60Z" fill={`url(#${prefix}-reflection)`} />
    <g fill="none" stroke="#394038" strokeWidth="2" opacity=".65"><path d="M85 445V230Q85 215 120 215H270M1280 445V225Q1280 200 1190 200H960" />
      {afterHoursTubes.filter((tube) => !tube.blue).map((tube) => <path key={tube.id} d={`M${tube.clip[0]} ${tube.clip[1]}v13l8 9`} />)}
    </g>
    {afterHoursTubes.map((tube) => {
      const halo = tube.blue ? "#236bff" : "#ff341b";
      return <g key={tube.id} className={tube.flicker ? "after-hours-sign__flicker" : undefined}
        fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={tube.dim ? .76 : 1}>
        <path d={tube.d} stroke={halo} strokeWidth={tube.width * 5} opacity=".38" filter={`url(#${prefix}-bloom)`} />
        <path d={tube.d} stroke={halo} strokeWidth={tube.width * 2.8} opacity=".55" filter={`url(#${prefix}-halo)`} />
        <path d={tube.d} stroke={halo} strokeWidth={tube.width * 1.6} opacity=".85" filter={`url(#${prefix}-near)`} />
        <path d={tube.d} stroke={tube.blue ? "#6eacff" : "#ff6549"} strokeWidth={tube.width} />
        <path d={tube.d} stroke={tube.blue ? "#edf4ff" : "#fff2df"} strokeWidth={tube.width * .52} />
      </g>;
    })}
    <g className="after-hours-vinyl" data-letter="o">
      <g className="after-hours-vinyl__disc" fill="none" strokeLinecap="round">
        {/* Groove arcs and label use the same warm core/red halo as the tubes. */}
        {[25, 18, 7].map((radius) => {
          const groove = radius === 7
            ? 'M884 174 A7 7 0 1 1 884 188 A7 7 0 1 1 884 174'
            : `M${884 - radius} 181 A${radius} ${radius} 0 0 1 884 ${181 - radius} M${884 + radius} 181 A${radius} ${radius} 0 0 1 884 ${181 + radius}`;
          return <g key={radius} opacity={radius === 7 ? .9 : .72}>
            <path d={groove} stroke="#ff341b" strokeWidth="7" opacity=".55" filter={`url(#${prefix}-near)`} />
            <path d={groove} stroke="#ff6549" strokeWidth="2.8" />
            <path d={groove} stroke="#fff2df" strokeWidth="1.25" />
          </g>;
        })}
        <circle cx="884" cy="181" r="1.5" fill="#fff2df" stroke="none" />
      </g>
    </g>
    <g fill="#778174" stroke="#172321" strokeWidth="1">
      {afterHoursTubes.filter((tube) => !tube.blue).map((tube) => <rect key={tube.id} x={tube.clip[0] - 4} y={tube.clip[1] - 5} width="8" height="11" rx="2" opacity=".75" />)}
    </g>
    {[[60, 50], [1340, 50], [60, 445], [1340, 445]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#6d7060" />)}
  </svg>;
}
