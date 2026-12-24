/**
 * The 2D blueprint: what ?gl=0, software renderers, and no-WebGL devices
 * get. A dimensioned drawing of the same nine-segment sting the 3D scene
 * casts — tapered vertebrae with collar seams on the tail arc, blade at the tip.
 */
const ARC: [number, number][] = [
  [392, 420], [402, 330], [380, 238], [322, 158], [238, 104],
  [146, 96], [76, 132], [42, 196],
];

function segments(): { cx: number; cy: number; rx: number; ry: number; deg: number; lamp: boolean }[] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 90; i++) {
    const t = (i / 90) * (ARC.length - 1);
    const a = ARC[Math.floor(t)];
    const b = ARC[Math.min(ARC.length - 1, Math.floor(t) + 1)];
    const f = t - Math.floor(t);
    pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return Array.from({ length: 9 }, (_, i) => {
    const c = pts[Math.round(((i + 0.5) / 9) * 90)];
    const n = pts[Math.min(90, Math.round(((i + 0.5) / 9) * 90) + 4)];
    const ang = Math.atan2(n[1] - c[1], n[0] - c[0]);
    const ry = 30 * Math.pow(0.42, i / 8) + 4;
    return {
      cx: c[0], cy: c[1], rx: ry * 1.55, ry,
      deg: (ang * 180) / Math.PI, lamp: i === 8,
    };
  });
}

export default function Fallback2D({ reason }: { reason: string }) {
  return (
    <svg
      className="fallback-svg"
      viewBox="0 0 520 520"
      role="img"
      aria-label={`Blueprint drawing of the nine-segment sting. 3D is off: ${reason}.`}
    >
      <line x1="260" y1="24" x2="260" y2="496" className="fb-hair" />
      <line x1="24" y1="260" x2="496" y2="260" className="fb-hair" />
      <circle cx="230" cy="250" r="205" className="fb-dim" />
      <circle cx="230" cy="250" r="205" className="fb-dim fb-dim--faint" strokeDasharray="3 7" transform="rotate(12 230 250)" />
      {segments().map((s, i) => (
        <g key={i} transform={`rotate(${s.deg} ${s.cx} ${s.cy})`}>
          <ellipse cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry}
            className={s.lamp ? "fb-seg fb-seg--lamp" : "fb-seg"} />
          <line x1={s.cx - s.rx * 0.45} y1={s.cy - s.ry} x2={s.cx - s.rx * 0.45} y2={s.cy + s.ry}
            className={s.lamp ? "fb-dim fb-seg--lamp" : "fb-dim"} />
        </g>
      ))}
      <polygon points="42,196 8,238 34,214" className="fb-seg fb-seg--lamp" />
      <g className="fb-dim">
        <line x1="42" y1="478" x2="440" y2="478" />
        <line x1="42" y1="470" x2="42" y2="486" />
        <line x1="440" y1="470" x2="440" y2="486" />
      </g>
      <circle cx="440" cy="250" r="4" className="fb-dot" />
      <text x="241" y="468" textAnchor="middle" className="fb-text">
        nine segments, fig. 01 in 2D
      </text>
      <text x="36" y="48" className="fb-text">3D off, drawing shown</text>
    </svg>
  );
}
