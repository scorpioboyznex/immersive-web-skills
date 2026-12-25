"use client";

/**
 * The designed 2D state (?gl=0, software GPU, no WebGL) and the hero
 * poster that paints before the three.js chunk arrives: the same tail as a
 * technical drawing — angular armour-plate linework, bevel lines, rivets,
 * bellows joints, centreline, dimension line, leader annotations, hatched
 * ground. It lives in its own safe zone (right on desktop, top on mobile)
 * so no stroke ever crosses a word: every word still reads, provably.
 */

// Segment centres along the tail arc, viewBox 800×560, ground at y=452.
const SEGMENTS = [
  { x: 102, y: 348, rx: 44, ry: 54, rot: -12 },
  { x: 132, y: 276, rx: 44, ry: 66, rot: -24 },
  { x: 198, y: 186, rx: 38, ry: 60, rot: -38 },
  { x: 294, y: 124, rx: 33, ry: 55, rot: -54 },
  { x: 404, y: 96, rx: 28, ry: 50, rot: -72 },
  { x: 514, y: 102, rx: 24, ry: 46, rot: -92 },
  { x: 610, y: 140, rx: 21, ry: 42, rot: -112 },
  { x: 678, y: 210, rx: 18, ry: 38, rot: -130 },
  { x: 718, y: 292, rx: 15, ry: 34, rot: -148 },
] as const;

/** Angular shield outline — flat dorsal deck, bevelled shoulders, keel. */
function shield(rx: number, ry: number, s = 1) {
  const pts: [number, number][] = [
    [-0.42, -1], [0.42, -1], [0.94, -0.52], [1, 0.18],
    [0.55, 0.82], [0, 1], [-0.55, 0.82], [-1, 0.18], [-0.94, -0.52],
  ];
  return pts.map(([x, y]) => `${(x * rx * s).toFixed(1)},${(y * ry * s).toFixed(1)}`).join(" ");
}

export default function Fallback2D({
  active = -1,
  poster = false,
}: {
  active?: number;
  poster?: boolean;
}) {
  return (
    <svg
      className="fallback-svg"
      viewBox="0 0 800 560"
      role={poster ? undefined : "img"}
      aria-label={
        poster
          ? undefined
          : "Technical drawing of the nine-segment armoured steel tail over the test yard"
      }
      aria-hidden={poster || undefined}
    >
      <defs>
        <pattern id="fb-hatch" width="9" height="9" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="9" className="fb-hatch-line" />
        </pattern>
      </defs>

      {/* faint construction grid */}
      {[120, 240, 360].map((y) => (
        <line key={y} x1="16" y1={y} x2="784" y2={y} className="fb-grid" />
      ))}

      {/* spine centreline, dash-dot */}
      <path
        d="M102 348 C100 268 140 206 222 160 C332 86 500 72 596 132 C674 184 722 282 734 380"
        className="fb-spine"
      />

      {/* segments: armour plate + inner bevel + rivets + seam + blade */}
      {SEGMENTS.map((s, i) => {
        const on = i === active;
        return (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
            {/* dorsal blade */}
            <path
              d={(() => { const f = i === 0 ? 0.42 : 1; return `M${s.rx * 0.5},${-s.ry * 0.7} Q${s.rx * (0.5 + f)},${-s.ry * 0.42} ${s.rx * (0.5 + 1.32 * f)},${-s.ry * 0.05} Q${s.rx * (0.5 + 0.6 * f)},${s.ry * 0.12} ${s.rx * 0.72},${s.ry * 0.34} Q${s.rx * 0.55},${-s.ry * 0.1} ${s.rx * 0.5},${-s.ry * 0.7} Z`; })()}
              className={on ? "fb-fin fb-fin--on" : "fb-fin"}
            />
            <polygon points={shield(s.rx, s.ry)} className={on ? "fb-seg fb-seg--on" : "fb-seg"} />
            <polygon points={shield(s.rx, s.ry, 0.74)} className="fb-bevel" />
            {/* deck plate line */}
            <line x1={-s.rx * 0.42} y1={-s.ry * 0.86} x2={s.rx * 0.42} y2={-s.ry * 0.86} className="fb-bevel" />
            {/* seam */}
            <line
              x1={-s.rx * 0.97} y1={s.ry * 0.52}
              x2={s.rx * 0.97} y2={s.ry * 0.52}
              className={on ? "fb-seam fb-seam--on" : "fb-seam"}
            />
            {/* rivets */}
            {[
              [-0.62, -0.42], [0.62, -0.42], [-0.72, 0.3], [0.72, 0.3],
            ].map(([fx, fy], k) => (
              <circle key={k} cx={fx * s.rx} cy={fy * s.ry} r="2.6" className="fb-rivet" />
            ))}
            {/* vent slits */}
            {[-0.18, 0.02, 0.22].map((fy) => (
              <line
                key={fy}
                x1={-s.rx * 0.3} y1={fy * s.ry}
                x2={s.rx * 0.3} y2={fy * s.ry}
                className="fb-vent"
              />
            ))}
          </g>
        );
      })}

      {/* bellows joints between segments */}
      {SEGMENTS.slice(0, 8).map((s, i) => {
        const n = SEGMENTS[i + 1];
        const mx = (s.x + n.x) / 2;
        const my = (s.y + n.y) / 2;
        return (
          <g key={`joint-${i}`}>
            <circle cx={mx} cy={my} r={Math.min(s.rx, n.rx) * 0.38} className="fb-joint" />
            <circle cx={mx} cy={my} r={Math.min(s.rx, n.rx) * 0.22} className="fb-joint" />
          </g>
        );
      })}

      {/* telson: angular bulb + blade to the ground point */}
      <g transform="translate(732 344) rotate(-12)">
        <polygon points={shield(23, 33)} className="fb-seg" />
        <polygon points={shield(23, 33, 0.72)} className="fb-bevel" />
        <polygon points="-13,24 13,24 0,108" className="fb-blade" />
        <line x1="0" y1="24" x2="0" y2="108" className="fb-bevel" />
        <circle cx="0" cy="108" r="5" className="fb-tip" />
      </g>

      {/* footing: one clean stepped plinth — slab, pedestal, anchor
          bolts. No stacked construction lines at the base. */}
      <rect x="42" y="436" width="120" height="16" className="fb-base" />
      <polygon points="72,436 132,436 122,406 82,406" className="fb-seg" />
      <line x1="82" y1="406" x2="122" y2="406" className="fb-seam" />
      {[58, 146].map((x) => (
        <circle key={x} cx={x} cy="444" r="3.2" className="fb-rivet" />
      ))}

      {/* ground line + section hatch */}
      <line x1="8" y1="452" x2="792" y2="452" className="fb-ground" />
      {Array.from({ length: 26 }, (_, i) => (
        <line
          key={i}
          x1={20 + i * 30} y1="452"
          x2={8 + i * 30} y2="466"
          className="fb-hatch-tick"
        />
      ))}

      {/* dimension line: nine stations */}
      <line x1="96" y1="486" x2="718" y2="486" className="fb-dim" />
      <polygon points="96,486 108,482 108,490" className="fb-dim-head" />
      <polygon points="718,486 706,482 706,490" className="fb-dim-head" />
      {SEGMENTS.map((s, i) => (
        <g key={`dim-${i}`}>
          <line x1={s.x} y1="478" x2={s.x} y2="494" className="fb-dim" />
          <circle
            cx={s.x} cy="486"
            r={i === active ? 5.5 : 3.5}
            className={i === active ? "fb-marker fb-marker--on" : "fb-marker"}
          />
          <text x={s.x} y="518" textAnchor="middle" className="fb-num">
            {String(i + 1).padStart(2, "0")}
          </text>
        </g>
      ))}
      <text x="407" y="542" textAnchor="middle" className="fb-anno fb-anno--minor">
        NINE SEGMENTS · ONE SKILL EACH
      </text>

      {/* leader annotations */}
      <g className="fb-leader">
        <line x1="404" y1="52" x2="404" y2="30" />
        <line x1="404" y1="30" x2="470" y2="30" />
      </g>
      <text x="478" y="34" className="fb-anno fb-anno--big">ARMOUR PLATE</text>
      <g className="fb-leader">
        <line x1="644" y1="176" x2="700" y2="128" />
        <line x1="700" y1="128" x2="742" y2="128" />
      </g>
      <text x="742" y="118" textAnchor="end" className="fb-anno fb-anno--minor">BELLOWS JOINT</text>
      <g className="fb-leader">
        <line x1="736" y1="404" x2="690" y2="428" />
      </g>
      <text x="682" y="432" textAnchor="end" className="fb-anno fb-anno--big">TELSON BLADE</text>
      <text x="16" y="34" className="fb-anno fb-anno--big">FIG. 01 — TEST YARD</text>
      <text x="16" y="54" className="fb-anno fb-anno--dim fb-anno--minor">SCALE — THREE STOREYS</text>
    </svg>
  );
}
