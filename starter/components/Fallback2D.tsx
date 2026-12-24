/**
 * The 2D blueprint: what ?gl=0, software renderers, and no-WebGL devices get.
 * The drawing is the actual trefoil projection of the same knot the 3D scene
 * casts — a dimensioned technical figure, not a placeholder icon.
 */
function trefoilPath(scale: number): string {
  const pts: string[] = [];
  const N = 260;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    // Classic trefoil projection of a (2,3) torus knot.
    const x = Math.sin(t) + 2 * Math.sin(2 * t);
    const y = Math.cos(t) - 2 * Math.cos(2 * t);
    pts.push(`${i === 0 ? "M" : "L"}${(260 + x * scale).toFixed(1)},${(258 + y * scale).toFixed(1)}`);
  }
  return pts.join(" ") + " Z";
}

export default function Fallback2D({ reason }: { reason: string }) {
  return (
    <svg
      className="fallback-svg"
      viewBox="0 0 520 520"
      role="img"
      aria-label={`Blueprint drawing of the cast knot. 3D is off: ${reason}.`}
    >
      {/* crosshair + dimension circles */}
      <line x1="260" y1="24" x2="260" y2="496" className="fb-hair" />
      <line x1="24" y1="260" x2="496" y2="260" className="fb-hair" />
      <circle cx="260" cy="258" r="196" className="fb-dim" />
      <circle cx="260" cy="258" r="196" className="fb-dim fb-dim--faint" strokeDasharray="3 7" transform="rotate(12 260 258)" />

      {/* the knot: tube suggested by three concentric projections */}
      <path d={trefoilPath(66)} className="fb-knot fb-knot--outer" />
      <path d={trefoilPath(57)} className="fb-knot fb-knot--lamp" />
      <path d={trefoilPath(48)} className="fb-knot fb-knot--inner" />

      {/* dimension line with end ticks */}
      <g className="fb-dim">
        <line x1="64" y1="484" x2="456" y2="484" />
        <line x1="64" y1="476" x2="64" y2="492" />
        <line x1="456" y1="476" x2="456" y2="492" />
      </g>
      <circle cx="456" cy="258" r="4" className="fb-dot" />

      <text x="260" y="472" textAnchor="middle" className="fb-text">
        Ø 392 — FIG. 01, 2D
      </text>
      <text x="36" y="48" className="fb-text">
        GL: OFF
      </text>
      <text x="484" y="48" textAnchor="end" className="fb-text">
        {reason.toUpperCase()}
      </text>
    </svg>
  );
}
