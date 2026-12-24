/**
 * The 2D blueprint: what ?gl=0, software renderers, and no-WebGL devices
 * get. A dimensioned drawing of the same nine-segment sting the 3D scene
 * casts — hexagonal segments on the tail arc, not a placeholder icon.
 */
const ARC: [number, number][] = [
  [392, 420], [402, 330], [380, 238], [322, 158], [238, 104],
  [146, 96], [76, 132], [42, 196],
];

function segments(): { points: string; lamp: boolean }[] {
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
    const r = 34 - i * 2.6;
    const points = Array.from({ length: 6 }, (_, k) => {
      const a = ang + (k / 6) * Math.PI * 2 + i * 0.21;
      return `${(c[0] + Math.cos(a) * r).toFixed(1)},${(c[1] + Math.sin(a) * r).toFixed(1)}`;
    }).join(" ");
    return { points, lamp: i === 8 };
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
        <polygon key={i} points={s.points} className={s.lamp ? "fb-seg fb-seg--lamp" : "fb-seg"} />
      ))}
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
