import { useId } from "react";

export function AtmosphericFlow({ className = "" }: { className?: string }) {
  const seed = useId();
  const glow = seed + "-glow";
  const grid = seed + "-grid";
  return (
    <svg className={`atmospheric-flow ${className}`} viewBox="0 0 720 580" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={glow}>
          <stop stopColor="currentColor" stopOpacity=".30" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <pattern id={grid} width="38" height="38" patternUnits="userSpaceOnUse">
          <path d="M 38 0 H 0 V 38" fill="none" stroke="currentColor" strokeOpacity=".12" />
        </pattern>
      </defs>
      <rect width="720" height="580" fill={`url(#${grid})`} />
      <ellipse cx="405" cy="294" rx="345" ry="265" fill={`url(#${glow})`} />
      <g fill="none" stroke="currentColor" transform="rotate(-19 405 290)">
        {Array.from({ length: 16 }, (_, i) => {
          const rx = 58 + i * 17;
          const ry = 41 + i * 10;
          const d = `M ${410 - rx} ${286 + i * .7}
            C ${410 - rx} ${286 - ry} ${430 - rx * .12} ${286 - ry * 1.2} 452 ${286 - ry * .85}
            C ${455 + rx * .72} ${286 - ry * .7} ${410 + rx} ${278 + ry * .38} ${377 + rx * .60} ${286 + ry}
            C ${397 - rx * .25} ${286 + ry * 1.12} ${415 - rx} ${297 + ry * .55} ${410 - rx} ${286 + i * .7} Z`;
          return <path key={rx} d={d} strokeWidth={i % 5 === 0 ? 1.35 : .8} opacity={i % 5 === 0 ? .56 : .27} />;
        })}
        <path d="M104 382 C 215 288 274 201 403 279 S638 401 705 238" className="atmospheric-flow-ribbon" strokeWidth="2" />
      </g>
      <g fill="currentColor" opacity=".65">
        <circle cx="316" cy="253" r="3" /><circle cx="505" cy="348" r="2.5" /><circle cx="584" cy="187" r="2" />
        <circle cx="181" cy="372" r="1.7" /><circle cx="448" cy="142" r="1.6" />
      </g>
      <path d="M 48 83 h 28 m -14 -14 v 28 M 663 498 h 28 m -14 -14 v 28" fill="none" stroke="currentColor" opacity=".56" />
    </svg>
  );
}
