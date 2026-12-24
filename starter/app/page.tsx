"use client";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { newDragState, type Tier } from "@/components/Arena";
import Fallback2D from "@/components/Fallback2D";
import { useMotionPrefs } from "@/components/motion-context";
import { detectGl } from "@/lib/motion";

const Arena = dynamic(() => import("@/components/Arena"), { ssr: false });

const SKILLS = [
  { name: "Art direction", desc: "Kill the template before code. One sentence that fails the swap test, three live references, one bold decision written down.", spec: "Swap test, then DESIGN.md" },
  { name: "3D scene", desc: "React Three Fiber with a GPU gate, a kill-switch, and instancing. The scene earns its pixels or it does not ship.", spec: "DPR capped at 1.75, ?gl=0 always works" },
  { name: "Motion", desc: "GSAP choreography where scroll is the story. One gate for every moving thing, and a pause button that means it.", spec: "Reduced motion writes final values" },
  { name: "Shaders", desc: "Custom light for when materials run out of vocabulary. OGL, small uniforms, no decorative noise fields.", spec: "One authored moment, not effects" },
  { name: "Performance", desc: "Budgets that survive a mid-range phone, not a keynote. Measured on the render, not the bundle report.", spec: "LCP under 2.0s, CLS under 0.05" },
  { name: "Mobile 375", desc: "Composed for the thumb at 375px, never shrunk from desktop. The phone layout is designed, not stacked.", spec: "Touch targets at least 44px" },
  { name: "Taste audit", desc: "Real screenshots, second eyes, a hard gate. The builder never scores their own work.", spec: "Gate 7.2, no axis under 6.8" },
  { name: "DESIGN.md", desc: "Type, colour, material, and motion written before components. The contract every later decision answers to.", spec: "Five colours, one accent, one radius" },
  { name: "Ship", desc: "Deploy, review the live render, fix, redeploy. Only then is it final. A build log is not proof.", spec: "Desktop and 375px, every deploy" },
] as const;

const TIERS: { label: string; name: string }[] = [
  { label: "T0", name: "wireframe" },
  { label: "T1", name: "flat" },
  { label: "T2", name: "chrome" },
  { label: "T3", name: "glass" },
  { label: "T4", name: "molten" },
];

/** Station entrances vary by composition (impeccable: never one identical
 *  entrance on every section). Transform and opacity only. */
const ENTRANCES = [
  { x: -56, y: 0 }, { x: 56, y: 0 }, { x: 0, y: 64 },
  { x: -40, y: 40 }, { x: 0, y: 80 },
] as const;

export default function Page() {
  const [active, setActive] = useState(0);
  const [tier, setTier] = useState<Tier>(2);
  const [copied, setCopied] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const drag = useRef(newDragState());
  const grab = useRef<{ x: number; t: number; samples: { x: number; t: number }[] } | null>(null);
  const { paused, togglePaused } = useMotionPrefs();
  const reduced = useReducedMotion() ?? false;
  const frozen = paused || reduced;

  useEffect(() => {
    setGl(detectGl(window.location.search).mode === "webgl");
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      }),
      { rootMargin: "-45% 0px" },
    );
    document.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const cmd = "npx skills add scorpioboyznex/immersive-web-skills";

  /* Drag anywhere in the hero. The text layer is pointer-events:none, so the
   * headline can never be selected or block the gesture; only real controls
   * take events. Velocity is sampled and handed to the scene on release. */
  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX, t: performance.now(), samples: [{ x: e.clientX, t: performance.now() }] };
    drag.current.dragging = true;
    drag.current.velY = 0;
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    drag.current.rotY += dx * 0.0052;
    drag.current.explodeTarget = Math.min(1, Math.abs(e.clientX - g.samples[0].x) / 260);
    g.x = e.clientX;
    g.samples.push({ x: e.clientX, t: performance.now() });
    if (g.samples.length > 6) g.samples.shift();
    drag.current.invalidate?.();
  };
  const onUp = () => {
    const g = grab.current;
    if (g && g.samples.length > 1) {
      const first = g.samples[0];
      const last = g.samples[g.samples.length - 1];
      const dt = Math.max(16, last.t - first.t) / 1000;
      drag.current.velY = ((last.x - first.x) / dt) * 0.0052;
    }
    grab.current = null;
    drag.current.dragging = false;
    drag.current.explodeTarget = 0;
    drag.current.invalidate?.();
  };

  return (
    <main>
      <noscript><style>{".station article{opacity:1!important;transform:none!important}"}</style></noscript>
      <div className="arena" aria-hidden>
        {gl === true
          ? <Arena tier={tier} active={active} frozen={frozen} drag={drag} />
          : gl === false
            ? <div className="fallback-wrap"><Fallback2D reason="WebGL off" /></div>
            : null}
      </div>
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <header className="top">
        <span className="wordmark">Scorpio Boyz Nex</span>
        <button type="button" className="pause" onClick={togglePaused} aria-pressed={paused}>
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      </header>

      <section className="hero">
        <div
          className="drag-layer"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-hidden
        />
        <p className="fig" aria-hidden>
          <span className="fig-line" />
          fig. 01, the sting. Nine segments, one per skill.
        </p>
        <div className="hero-copy">
          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            A 3D website that survives a phone.
          </motion.h1>
          <motion.p
            className="lede"
            initial={reduced ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          >
            Nine lean skills teach any AI to art-direct, build, and audit an
            immersive site. This page is the proof. Drag the sting apart,
            then switch its render tier.
          </motion.p>
          <div className="tiers" role="tablist" aria-label="Render tier">
            {TIERS.map((t, i) => (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={tier === i}
                className={tier === i ? "on" : ""}
                onClick={() => setTier(i as Tier)}
              >
                <span className="tier-label">{t.label}</span>
                <span className="tier-name">{t.name}</span>
              </button>
            ))}
          </div>
          <p className="readout">
            tier {TIERS[tier].label} {TIERS[tier].name}, dpr capped 1.75,
            pause and ?gl=0 always available
          </p>
        </div>
      </section>

      <section className="index-wrap" aria-label="The nine skills">
        <h2 className="index-title">The nine skills</h2>
        <nav className="index">
          {SKILLS.map((s, i) => (
            <a
              key={s.name}
              href={`#s${i}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className={active === i ? "on" : ""}
            >
              <span className="index-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="index-name">{s.name}</span>
              <span className="index-spec">{s.spec}</span>
            </a>
          ))}
        </nav>
      </section>

      {SKILLS.map((s, i) => {
        const v = i % 5;
        const from = ENTRANCES[v];
        return (
          <section key={s.name} id={`s${i}`} data-i={i} className={`station v${v}`}>
            <motion.article
              initial={reduced ? false : { opacity: 0, x: from.x, y: from.y }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="ghost" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
              <p className="station-num">Skill {i + 1} of 9</p>
              <h2>{s.name}</h2>
              <p className="station-desc">{s.desc}</p>
              <p className="station-spec">{s.spec}</p>
            </motion.article>
          </section>
        );
      })}

      <section className="ship">
        <h2>Install it into your AI.</h2>
        <p>
          Claude, Codex, Cursor, Antigravity, Copilot, Gemini. One command,
          nine skills, art direction first. This starter is MIT; GSAP, used
          by the motion skill, is under GreenSock&rsquo;s Standard License,
          not MIT.
        </p>
        <a className="repo" href="https://github.com/scorpioboyznex/immersive-web-skills">
          github.com/scorpioboyznex/immersive-web-skills
        </a>
      </section>

      <footer className="install">
        <code>{cmd}</code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(cmd);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </footer>
    </main>
  );
}
