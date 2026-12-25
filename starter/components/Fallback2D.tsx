"use client";

/**
 * The designed 2D state (?gl=0, software GPU, no WebGL) and the hero
 * poster that paints before the three.js chunk arrives: the WHOLE
 * machine as a technical drawing (round 2) — wide prosoma, tapered
 * mesosoma, eight jointed legs, pedipalp claws with an open pincer
 * gap, and the nine-segment tail arcing over it to plant the telson
 * between the claws. Angular armour-plate linework, bevel lines,
 * rivets, bellows joints, centreline, dimension line, leader
 * annotations, hatched ground. It lives in its own safe zone (right
 * on desktop, top on mobile) so no stroke ever crosses a word.
 */

// Tail segment centres along the arc, viewBox 800x560, ground y=452.
const SEGMENTS = [
  { x: 190, y: 300, rx: 30, ry: 42, rot: -18 },
  { x: 222, y: 212, rx: 29, ry: 44, rot: -32 },
  { x: 292, y: 146, rx: 26, ry: 42, rot: -50 },
  { x: 388, y: 110, rx: 23, ry: 40, rot: -68 },
  { x: 490, y: 102, rx: 20, ry: 37, rot: -86 },
  { x: 582, y: 128, rx: 18, ry: 34, rot: -104 },
  { x: 652, y: 188, rx: 16, ry: 31, rot: -122 },
  { x: 692, y: 268, rx: 14, ry: 28, rot: -140 },
  { x: 706, y: 348, rx: 12, ry: 25, rot: -156 },
] as const;

// Body sections, rear to front: mesosoma tapers, prosoma is widest.
const BODY = [
  { x: 215, y: 368, rx: 24, ry: 36 },
  { x: 282, y: 362, rx: 30, ry: 44 },
  { x: 362, y: 356, rx: 36, ry: 52 },
  { x: 455, y: 350, rx: 42, ry: 60 },
  { x: 560, y: 344, rx: 52, ry: 80 }, // prosoma
] as const;

// Near legs: hip -> knee -> foot. Far legs reuse, offset and faint.
const LEGS = [
  { hip: [585, 382], knee: [618, 414], foot: [648, 452] },
  { hip: [500, 386], knee: [522, 420], foot: [548, 452] },
  { hip: [415, 388], knee: [428, 422], foot: [452, 452] },
  { hip: [335, 388], knee: [342, 420], foot: [360, 452] },
] as const;

/** Angular shield outline — flat dorsal deck, bevelled shoulders, keel. */
function shield(rx: number, ry: number, s = 1) {
  const pts: [number, number][] = [
    [-0.42, -1], [0.42, -1], [0.94, -0.52], [1, 0.18],
    [0.55, 0.82], [0, 1], [-0.55, 0.82], [-1, 0.18], [-0.94, -0.52],
  ];
  return pts.map(([x, y]) => `${(x * rx * s).toFixed(1)},${(y * ry * s).toFixed(1)}`).join(" ");
}

function Leg({ hip, knee, foot, far = false }: {
  hip: readonly number[]; knee: readonly number[]; foot: readonly number[];
  far?: boolean;
}) {
  const dx = far ? -24 : 0;
  const dy = far ? -10 : 0;
  return (
    <g className={far ? "fb-far" : undefined}>
      <polyline
        points={`${hip[0] + dx},${hip[1] + dy} ${knee[0] + dx},${knee[1] + dy} ${foot[0] + dx},452`}
        className="fb-leg"
      />
      <circle cx={knee[0] + dx} cy={knee[1] + dy} r="7" className="fb-joint-disc" />
      <circle cx={hip[0] + dx} cy={hip[1] + dy} r="6" className="fb-joint-disc" />
      {/* foot pad planted on the ground line */}
      <line x1={foot[0] + dx - 15} y1="452" x2={foot[0] + dx + 17} y2="452" className="fb-pad" />
    </g>
  );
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
          : "Technical drawing of the whole mechanical scorpion: prosoma, eight legs, pedipalp claws and the nine-segment armoured tail planting its sting"
      }
      aria-hidden={poster || undefined}
    >
      {/* faint construction grid */}
      {[120, 240, 360].map((y) => (
        <line key={y} x1="16" y1={y} x2="784" y2={y} className="fb-grid" />
      ))}

      {/* spine centreline, dash-dot, tail base to sting tip */}
      <path
        d="M196 340 C198 252 248 168 340 128 C442 86 562 96 642 162 C696 206 712 302 713 392 L714 452"
        className="fb-spine"
      />

      {/* far-side claw + legs, faint for depth */}
      <g className="fb-far">
        <polyline points="618,338 666,298 698,316" className="fb-leg" />
        <g transform="translate(712 326) rotate(58)">
          <polygon points={shield(25, 37)} className="fb-seg" />
          <polygon points={shield(25, 37, 0.72)} className="fb-bevel" />
        </g>
        <polygon points="724,304 762,272 768,284 734,320" className="fb-blade" />
        <polygon points="730,340 768,358 762,370 724,354" className="fb-blade" />
      </g>
      {LEGS.map((l, i) => (
        <Leg key={`far-${i}`} {...l} far />
      ))}

      {/* tail segments: armour plate + inner bevel + rivets + seam */}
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
            <line x1={-s.rx * 0.42} y1={-s.ry * 0.86} x2={s.rx * 0.42} y2={-s.ry * 0.86} className="fb-bevel" />
            {/* seam, kept short: a joint mark, never a diagonal scribble */}
            <line
              x1={-s.rx * 0.66} y1={s.ry * 0.52}
              x2={s.rx * 0.66} y2={s.ry * 0.52}
              className={on ? "fb-seam fb-seam--on" : "fb-seam"}
            />
            {[
              [-0.62, -0.42], [0.62, -0.42], [-0.72, 0.3], [0.72, 0.3],
            ].map(([fx, fy], k) => (
              <circle key={k} cx={fx * s.rx} cy={fy * s.ry} r="2.6" className="fb-rivet" />
            ))}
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

      {/* bellows joints between tail segments */}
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

      {/* riser: rear body climbs into the tail base */}
      <polygon points="194,356 234,364 216,310 186,318" className="fb-seg" />
      <line x1="192" y1="336" x2="224" y2="340" className="fb-seam" />

      {/* body: tapered mesosoma into the wide prosoma */}
      {BODY.map((b, i) => (
        <g key={`body-${i}`} transform={`translate(${b.x} ${b.y}) rotate(90)`}>
          <polygon points={shield(b.rx, b.ry)} className="fb-seg" />
          <polygon points={shield(b.rx, b.ry, 0.76)} className="fb-bevel" />
          <line x1={-b.rx * 0.42} y1={-b.ry * 0.86} x2={b.rx * 0.42} y2={-b.ry * 0.86} className="fb-bevel" />
          {[-0.2, 0, 0.2].map((fy) => (
            <line
              key={fy}
              x1={-b.rx * 0.34} y1={fy * b.ry}
              x2={b.rx * 0.1} y2={fy * b.ry}
              className="fb-vent"
            />
          ))}
          {[
            [-0.6, -0.5], [0.6, -0.5], [-0.66, 0.42], [0.66, 0.42],
          ].map(([fx, fy], k) => (
            <circle key={k} cx={fx * b.rx} cy={fy * b.ry} r="2.8" className="fb-rivet" />
          ))}
        </g>
      ))}

      {/* head under the sting: brow, eye cluster, chelicerae */}
      <g transform="translate(652 356) rotate(90)">
        <polygon points={shield(34, 40)} className="fb-seg" />
        <polygon points={shield(34, 40, 0.74)} className="fb-bevel" />
      </g>
      <line x1="632" y1="326" x2="676" y2="330" className="fb-seam" />
      <circle cx="670" cy="342" r="4.4" className="fb-tip" />
      <circle cx="646" cy="320" r="3.2" className="fb-tip" />
      <circle cx="662" cy="316" r="3.2" className="fb-tip" />
      <polygon points="686,372 708,392 690,392" className="fb-blade" />
      <polygon points="680,384 696,404 680,402" className="fb-blade" />

      {/* near legs in front of the body */}
      {LEGS.map((l, i) => (
        <Leg key={`near-${i}`} {...l} />
      ))}

      {/* near pedipalp claw: arm, bulky palm, open pincer */}
      <polyline points="626,384 680,348 714,366" className="fb-leg" />
      <circle cx="680" cy="348" r="9" className="fb-joint-disc" />
      <g transform="translate(728 380) rotate(62)">
        <polygon points={shield(32, 46)} className="fb-seg" />
        <polygon points={shield(32, 46, 0.74)} className="fb-bevel" />
        <line x1="-14" y1="-34" x2="14" y2="-34" className="fb-bevel" />
      </g>
      <polygon points="740,350 778,316 785,329 752,368" className="fb-blade" />
      <polygon points="748,402 784,424 777,438 740,418" className="fb-blade" />

      {/* telson: bulb + blade planted between the claws */}
      <g transform="translate(711 398) rotate(-8)">
        <polygon points={shield(17, 24)} className="fb-seg" />
        <polygon points={shield(17, 24, 0.72)} className="fb-bevel" />
      </g>
      <polygon points="698,414 725,414 714,452" className="fb-blade" />
      <line x1="711" y1="414" x2="714" y2="452" className="fb-bevel" />
      <circle cx="714" cy="452" r="5" className="fb-tip" />
      {/* contact pool ticks at the plant point */}
      <line x1="688" y1="452" x2="702" y2="452" className="fb-pool" />
      <line x1="726" y1="452" x2="740" y2="452" className="fb-pool" />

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
      <line x1="190" y1="486" x2="706" y2="486" className="fb-dim" />
      <polygon points="190,486 202,482 202,490" className="fb-dim-head" />
      <polygon points="706,486 694,482 694,490" className="fb-dim-head" />
      {SEGMENTS.map((s, i) => (
        <g key={`dim-${i}`}>
          <line x1={s.x} y1="478" x2={s.x} y2="494" className="fb-dim" />
          <circle
            cx={s.x} cy="486"
            r={i === active ? 5.5 : 3.5}
            className={i === active ? "fb-marker fb-marker--on" : "fb-marker"}
          />
          <text x={s.x + (i === 7 ? -9 : i === 8 ? 9 : 0)} y="518" textAnchor="middle" className="fb-num">
            {String(i + 1).padStart(2, "0")}
          </text>
        </g>
      ))}
      <text x="448" y="542" textAnchor="middle" className="fb-anno fb-anno--minor">
        NINE SEGMENTS · ONE SKILL EACH
      </text>

      {/* leader annotations */}
      <g className="fb-leader">
        <line x1="490" y1="66" x2="490" y2="40" />
        <line x1="490" y1="40" x2="556" y2="40" />
      </g>
      <text x="564" y="44" className="fb-anno fb-anno--big">ARMOUR PLATE</text>
      <g className="fb-leader">
        <line x1="652" y1="188" x2="706" y2="140" />
        <line x1="706" y1="140" x2="742" y2="140" />
      </g>
      <text x="742" y="130" textAnchor="end" className="fb-anno fb-anno--minor">BELLOWS JOINT</text>
      <g className="fb-leader">
        <line x1="752" y1="330" x2="736" y2="272" />
        <line x1="736" y1="272" x2="700" y2="272" />
      </g>
      <text x="692" y="276" textAnchor="end" className="fb-anno fb-anno--minor">PEDIPALP CLAW</text>
      <g className="fb-leader">
        <line x1="714" y1="428" x2="668" y2="444" />
      </g>
      <text x="652" y="448" textAnchor="end" className="fb-anno fb-anno--big">TELSON BLADE</text>
      <text x="16" y="34" className="fb-anno fb-anno--big">FIG. 01 — TEST YARD</text>
      <text x="16" y="54" className="fb-anno fb-anno--dim fb-anno--minor">SCALE — THREE STOREYS</text>
    </svg>
  );
}
