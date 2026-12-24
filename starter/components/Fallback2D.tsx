/**
 * The 2D blueprint: what ?gl=0, software renderers, and no-WebGL devices
 * get. Same class as the sculpture, drawn: nine lathe-profile vertebrae
 * (the exact profile points the 3D lathe uses) along the tail arc,
 * collar seam on each swell, centreline, dimension lines with ticks,
 * stem, plinth, ruled disc. Not an egg oval (AUDIT2).
 */
const ARC: [number, number][] = [
  [392, 420], [402, 330], [380, 238], [322, 158], [238, 104],
  [146, 96], [76, 132], [42, 196],
];
const PROFILE: [number, number][] = [
  [0.3, -0.52], [0.78, -0.46], [0.97, -0.3], [1, -0.05],
  [0.95, 0.2], [0.78, 0.4], [0.45, 0.5], [0.12, 0.54],
];

function arcPoints(): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 180; i++) {
    const t = (i / 180) * (ARC.length - 1);
    const a = ARC[Math.floor(t)];
    const b = ARC[Math.min(ARC.length - 1, Math.floor(t) + 1)];
    const f = t - Math.floor(t);
    const g = f * f * (3 - 2 * f);
    pts.push([a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]);
  }
  return pts;
}

function segments() {
  const pts = arcPoints();
  return Array.from({ length: 9 }, (_, i) => {
    const idx = Math.round(((i + 0.5) / 9) * 180);
    const c = pts[idx];
    const n = pts[Math.min(180, idx + 6)];
    const ang = Math.atan2(n[1] - c[1], n[0] - c[0]);
    const ux = Math.cos(ang), uy = Math.sin(ang);
    const vx = -uy, vy = ux;
    const r = 34 * Math.pow(0.42, i / 8) + 3;
    const len = 62 * Math.pow(0.9, i / 8);
    const pt = (rf: number, hf: number, side: number): [number, number] => [
      c[0] + ux * hf * len + vx * rf * r * side,
      c[1] + uy * hf * len + vy * rf * r * side,
    ];
    const all = [
      ...PROFILE.map(([rf, hf]) => pt(rf, hf, 1)),
      ...[...PROFILE].reverse().map(([rf, hf]) => pt(rf, hf, -1)),
    ];
    const path = all.map(([x, y], j) => `${j === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + " Z";
    const [x1, y1] = pt(0.99, -0.3, 1);
    const [x2, y2] = pt(0.99, -0.3, -1);
    return { path, collar: [x1, y1, x2, y2] as const, cx: c[0], cy: c[1] };
  });
}

export default function Fallback2D({ reason }: { reason: string }) {
  const centre = arcPoints()
    .map(([x, y], j) => `${j === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(" ");
  return (
    <svg
      className="fallback-svg"
      viewBox="0 0 520 540"
      role="img"
      aria-label={`Blueprint drawing of the nine-segment sting. 3D is off: ${reason}.`}
    >
      <line x1="260" y1="16" x2="260" y2="512" className="fb-hair" />
      <line x1="16" y1="260" x2="504" y2="260" className="fb-hair" />
      <ellipse cx="392" cy="486" rx="118" ry="20" className="fb-dim fb-dim--faint" />
      <ellipse cx="392" cy="486" rx="76" ry="12" className="fb-dim fb-dim--faint" />
      <path d={centre} className="fb-centre" />
      {segments().map((s, i) => (
        <g key={i}>
          <path d={s.path} className={i === 8 ? "fb-seg fb-seg--lamp" : "fb-seg"} />
          <line x1={s.collar[0]} y1={s.collar[1]} x2={s.collar[2]} y2={s.collar[3]}
            className={i === 0 ? "fb-collar fb-collar--lamp" : "fb-collar"} />
          <circle cx={s.cx} cy={s.cy} r="1.8" className="fb-dot" />
        </g>
      ))}
      <polygon points="52,182 6,246 44,208" className="fb-seg fb-seg--lamp" />
      <polygon points="378,442 406,442 418,478 366,478" className="fb-seg" />
      <ellipse cx="392" cy="482" rx="64" ry="11" className="fb-seg" />
      <ellipse cx="392" cy="480" rx="44" ry="7" className="fb-collar fb-collar--lamp" fill="none" />
      <g className="fb-dim">
        <line x1="42" y1="452" x2="42" y2="514" className="fb-dim--faint" />
        <line x1="440" y1="452" x2="440" y2="514" className="fb-dim--faint" />
        <line x1="42" y1="508" x2="440" y2="508" />
        <line x1="42" y1="500" x2="42" y2="516" />
        <line x1="440" y1="500" x2="440" y2="516" />
      </g>
      <g className="fb-dim">
        <line x1="392" y1="420" x2="466" y2="394" />
        <circle cx="392" cy="420" r="2.4" className="fb-dot" />
      </g>
      <text x="470" y="390" className="fb-text">r</text>
      <text x="241" y="500" textAnchor="middle" className="fb-text">
        nine segments, fig. 01 in 2D
      </text>
      <text x="28" y="42" className="fb-text">3D off, drawing shown</text>
      <text x="28" y="64" className="fb-text fb-text--faint">collar seam per segment, blade at tip</text>
    </svg>
  );
}
