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
  const warp = Array.from({ length: 37 }, (_, i) => 438 + i * 12.6);
  const shuttleX = poster ? 664 : 560 + (active % 3) * 90;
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

      {/* orthographic elevation: one frame plane, no perspective leak */}
      <g stroke="#2A3648" strokeWidth="6">
        <line x1="430" y1="150" x2="900" y2="150" />
      </g>

      {/* warp threads */}
      <g stroke="#9AA7B8" strokeWidth="1.4" opacity="0.75">
        {warp.map((x) => (
          <line key={x} x1={x} y1="231" x2={x} y2="470" />
        ))}
      </g>
      {/* the one blue thread */}
      <line x1={shuttleX} y1="162" x2={shuttleX} y2="433" stroke="#2E7CF6" strokeWidth="4" />

      {/* cloth: a rectangle in the frame plane, nine horizontal bands,
          numbers inside the selvedge — pure elevation, no trapezoid */}
      <rect x="430" y="470" width="470" height="272" fill="url(#weave)" />
      {bands.map((i) => {
        const y0 = 470 + (i * 272) / 9;
        const isActive = !poster && i === 8 - active;
        const num = 9 - i;
        return (
          <g key={i}>
            {i % 2 === 1 && <rect x="430" y={y0} width="470" height={272 / 9} fill="#070B12" opacity="0.07" />}
            {isActive && <rect x="430" y={y0} width="470" height={272 / 9} fill="#2E7CF6" opacity="0.28" />}
            <line x1="430" y1={y0} x2="900" y2={y0} stroke={isActive ? "#2E7CF6" : "#A99B78"} strokeWidth={isActive ? 3 : 1.6} />
            <text
              className={num === 1 || num === 5 || num === 9 ? "band-num band-num--major" : "band-num"}
              x="446" y={y0 + 21}
              fill={isActive ? "#1D5FC4" : "#5B6B82"} fontFamily="monospace" fontSize="16"
            >
              {String(num).padStart(2, "0")}
            </text>
          </g>
        );
      })}
      <rect x="430" y="470" width="470" height="272" fill="none" stroke="#EDE8DC" strokeWidth="2" />
      {/* blue weft across the cloth */}
      <line x1="430" y1="650" x2="900" y2="650" stroke="#2E7CF6" strokeWidth="3" opacity="0.9" />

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
      <g transform={`translate(${shuttleX} 448)`}>
        <polygon points="-92,0 -44,-15 44,-15 92,0 44,15 -44,15" fill="#232F42" stroke="#9AA7B8" strokeWidth="2" />
        <polygon points="44,-15 92,0 44,15" fill="#9AA7B8" />
        <polygon points="-44,-15 -92,0 -44,15" fill="#9AA7B8" />
        <rect x="-30" y="-7" width="60" height="14" fill="#1D5FC4" />
        <circle cx="0" cy="-15" r="6" fill="none" stroke="#9AA7B8" strokeWidth="3" />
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
        <rect x="562" y="94" width="251" height="8" fill="#2E7CF6" />
        <circle cx="680" cy="98" r="13" fill="#2E7CF6" />
        <text x="545" y="24" fill="#5B6B82" fontFamily="monospace" fontSize="16">
          pattern card · 9 holes · any weaver
        </text>
      </g>

      <text x="430" y="848" fill="#5B6B82" fontFamily="monospace" fontSize="16">
        {poster ? "elevation · nine-thread loom · one pass = one skill" : "elevation · one pass = one skill · blue band = current pass"}
      </text>
    </svg>
  );
}
