"use client";

/**
 * The designed 2D state (?gl=0, software GPU, no WebGL) and the hero
 * poster that paints before the three.js chunk arrives: the same tail as a
 * technical silhouette drawing on dawn fog. Nine segments, dorsal ridge
 * fins, oversized telson blade, yard line and station markers. If this
 * silhouette does not read at 64px, the 3D one would not either.
 */

// Segment centres along the tail arc, viewBox 800×520, ground at y=468.
const SEGMENTS = [
  { x: 92, y: 398, rx: 52, ry: 74, rot: -14 },
  { x: 128, y: 288, rx: 46, ry: 68, rot: -24 },
  { x: 196, y: 196, rx: 40, ry: 62, rot: -38 },
  { x: 292, y: 132, rx: 35, ry: 57, rot: -54 },
  { x: 404, y: 102, rx: 30, ry: 52, rot: -72 },
  { x: 516, y: 108, rx: 26, ry: 48, rot: -92 },
  { x: 612, y: 148, rx: 22, ry: 44, rot: -112 },
  { x: 680, y: 218, rx: 19, ry: 40, rot: -130 },
  { x: 720, y: 302, rx: 16, ry: 36, rot: -148 },
] as const;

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
      viewBox="0 0 800 520"
      role={poster ? undefined : "img"}
      aria-label={
        poster
          ? undefined
          : "Technical drawing of the nine-segment steel tail over the test yard"
      }
      aria-hidden={poster || undefined}
    >
      {/* horizon + yard markings */}
      <line x1="0" y1="468" x2="800" y2="468" className="fb-ground" />
      <line x1="40" y1="492" x2="760" y2="492" className="fb-yardline" />
      {SEGMENTS.map((s, i) => (
        <g key={`mark-${i}`}>
          <circle
            cx={s.x}
            cy={492}
            r={i === active ? 6 : 4}
            className={i === active ? "fb-marker fb-marker--on" : "fb-marker"}
          />
          <text x={s.x} y={514} textAnchor="middle" className="fb-num">
            {String(i + 1).padStart(2, "0")}
          </text>
        </g>
      ))}

      {/* spine centreline */}
      <path
        d="M92 470 C80 360 120 240 220 168 C330 92 500 78 596 140 C676 192 724 290 736 392"
        className="fb-spine"
      />

      {/* segments with dorsal ridge fins */}
      {SEGMENTS.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
          <polygon
            points={`0 ${-s.ry * 0.55} ${s.rx * 1.55} ${-s.ry * 0.1} ${s.rx * 0.4} ${s.ry * 0.42}`}
            className={i === active ? "fb-fin fb-fin--on" : "fb-fin"}
          />
          <ellipse
            rx={s.rx}
            ry={s.ry}
            className={i === active ? "fb-seg fb-seg--on" : "fb-seg"}
          />
          <line
            x1={-s.rx * 0.92}
            y1={s.ry * 0.52}
            x2={s.rx * 0.92}
            y2={s.ry * 0.52}
            className={i === active ? "fb-seam fb-seam--on" : "fb-seam"}
          />
        </g>
      ))}

      {/* telson: bulb + oversized blade pointing at the ground */}
      <g transform="translate(734 352) rotate(-14)">
        <ellipse rx="24" ry="34" className="fb-seg" />
        <polygon points="-13 18 13 18 0 104" className="fb-blade" />
        <circle cx="0" cy="104" r="5" className="fb-tip" />
      </g>
      {/* base planted in the concrete */}
      <polygon points="48 468 140 468 118 408 72 408" className="fb-base" />
    </svg>
  );
}
