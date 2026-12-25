"use client";

/**
 * The designed 2D state (?gl=0, software GPU, no WebGL) and the hero
 * poster that paints before the three.js chunk arrives: a technical
 * elevation of the nine-thread loom — frame, warp, woven cloth coming
 * out toward the viewer, pattern card with the 3×3 mark, shuttle, and
 * the nine bands annotated. A proud drawing, not an apology.
 */
export default function Fallback2D({
  active = 0,
  poster = false,
}: {
  active?: number;
  poster?: boolean;
}) {
  const warp = Array.from({ length: 37 }, (_, i) => 470 + i * 13);
  const bands = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg
      className="elevation"
      viewBox="355 0 800 900"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Technical elevation of the nine-thread loom: nine warp threads, nine woven bands, one blue thread, pattern card above"
    >
      <defs>
        <pattern id="weave" width="27" height="27" patternUnits="userSpaceOnUse">
          <rect width="27" height="27" fill="#EDE8DC" />
          <path d="M0 13.5H27M13.5 0V27" stroke="#D8CFB8" strokeWidth="2" />
          <path d="M0 0L27 27" stroke="#E2DAC6" strokeWidth="1" />
        </pattern>
        <pattern id="hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="none" />
          <path d="M0 0V10" stroke="#46566E" strokeWidth="1" />
        </pattern>
      </defs>

      {/* floor measure */}
      <line x1="400" y1="812" x2="1080" y2="812" stroke="#46566E" strokeWidth="1" />
      {Array.from({ length: 25 }, (_, i) => (
        <line key={i} x1={410 + i * 27} y1="812" x2={410 + i * 27} y2={i % 5 === 0 ? 796 : 804} stroke="#46566E" strokeWidth="1" />
      ))}

      {/* back frame */}
      <g stroke="#2A3648" strokeWidth="10">
        <line x1="500" y1="120" x2="500" y2="790" />
        <line x1="970" y1="120" x2="970" y2="790" />
        <line x1="480" y1="130" x2="990" y2="130" />
      </g>
      {/* depth braces */}
      <g stroke="#46566E" strokeWidth="3">
        <line x1="430" y1="170" x2="500" y2="120" />
        <line x1="900" y1="170" x2="970" y2="120" />
        <line x1="430" y1="760" x2="500" y2="790" />
        <line x1="900" y1="760" x2="970" y2="790" />
      </g>

      {/* warp threads */}
      <g stroke="#9AA7B8" strokeWidth="1.4" opacity="0.75">
        {warp.map((x) => (
          <line key={x} x1={x - 40} y1="215" x2={x - 40} y2="470" />
        ))}
      </g>
      {/* the one blue thread */}
      <line x1="664" y1="150" x2="664" y2="640" stroke="#2E7CF6" strokeWidth="4" />
      <circle cx="664" cy="470" r="7" fill="#2E7CF6" />

      {/* cloth: woven bands coming out toward the viewer */}
      <polygon points="430,470 900,470 1010,800 540,800" fill="url(#weave)" />
      <polygon points="430,470 900,470 1010,800 540,800" fill="none" stroke="#EDE8DC" strokeWidth="2" />
      {bands.map((i) => {
        const t0 = i / 9;
        const t1 = (i + 1) / 9;
        const y0 = 470 + t0 * 330;
        const y1 = 470 + t1 * 330;
        const lx0 = 430 + t0 * 110;
        const rx0 = 900 + t0 * 110;
        const lx1 = 430 + t1 * 110;
        const rx1 = 900 + t1 * 110;
        const isActive = !poster && i === 8 - active;
        return (
          <g key={i}>
            {isActive && (
              <polygon points={`${lx0},${y0} ${rx0},${y0} ${rx1},${y1} ${lx1},${y1}`} fill="#2E7CF6" opacity="0.28" />
            )}
            <line x1={lx0} y1={y0} x2={rx0} y2={y0} stroke={isActive ? "#2E7CF6" : "#B4A888"} strokeWidth={isActive ? 3 : 1.4} />
            <text x={rx0 + 18} y={y0 + 22} fill={isActive ? "#2E7CF6" : "#5B6B82"} fontFamily="monospace" fontSize="17">
              {String(9 - i).padStart(2, "0")}
            </text>
          </g>
        );
      })}
      {/* blue weft across the cloth */}
      <line x1="520" y1="640" x2="955" y2="640" stroke="#2E7CF6" strokeWidth="3" opacity="0.9" />

      {/* front frame */}
      <g stroke="#131B28" strokeWidth="26">
        <line x1="430" y1="170" x2="430" y2="790" />
        <line x1="900" y1="170" x2="900" y2="790" />
      </g>
      <g stroke="#EDE8DC" strokeWidth="1.6" opacity="0.55">
        <line x1="417" y1="170" x2="417" y2="790" />
        <line x1="887" y1="170" x2="887" y2="790" />
      </g>
      {/* top beam + rollers */}
      <rect x="400" y="150" width="530" height="34" fill="#131B28" stroke="#46566E" strokeWidth="1.4" />
      <rect x="430" y="205" width="470" height="26" rx="13" fill="#1B2637" stroke="#9AA7B8" strokeWidth="1.4" />
      <rect x="430" y="742" width="470" height="40" rx="20" fill="#1B2637" stroke="#9AA7B8" strokeWidth="1.4" />
      {/* reed comb */}
      <g stroke="#9AA7B8" strokeWidth="2">
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1={448 + i * 19} y1="428" x2={448 + i * 19} y2="472" />
        ))}
      </g>
      <rect x="420" y="418" width="490" height="12" fill="#131B28" stroke="#46566E" strokeWidth="1.2" />
      {/* bolts */}
      <g fill="#9AA7B8">
        {[[430, 167], [900, 167], [430, 762], [900, 762], [430, 424], [900, 424]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="6" />
        ))}
      </g>

      {/* shuttle */}
      <g transform={`translate(${poster ? 700 : 560 + (active % 3) * 90} 448)`}>
        <polygon points="-54,0 -26,-11 26,-11 54,0 26,11 -26,11" fill="#EDE8DC" stroke="#131B28" strokeWidth="2" />
        <polygon points="26,-11 54,0 26,11" fill="#2E7CF6" />
        <rect x="-26" y="-6" width="52" height="12" fill="#131B28" />
      </g>

      {/* pattern card with the mark, hanging above the beam */}
      <g>
        <line x1="600" y1="42" x2="600" y2="150" stroke="#46566E" strokeWidth="2" />
        <line x1="760" y1="42" x2="760" y2="150" stroke="#46566E" strokeWidth="2" />
        <rect x="545" y="34" width="270" height="128" fill="#EDE8DC" />
        <rect x="545" y="34" width="270" height="128" fill="none" stroke="#131B28" strokeWidth="2" />
        {[66, 98, 130].map((y) =>
          [620, 680, 740].map((x) =>
            x === 680 && y === 98 ? null : <circle key={`${x}-${y}`} cx={x} cy={y} r="11" fill="#070B12" />,
          ),
        )}
        <rect x="560" y="94" width="300" height="8" fill="#2E7CF6" />
        <circle cx="680" cy="98" r="13" fill="#2E7CF6" />
        <text x="545" y="24" fill="#5B6B82" fontFamily="monospace" fontSize="16">
          pattern card · 9 holes · any weaver
        </text>
      </g>

      <text x="430" y="848" fill="#5B6B82" fontFamily="monospace" fontSize="16">
        elevation · nine-thread loom · one pass = one skill
      </text>
    </svg>
  );
}
