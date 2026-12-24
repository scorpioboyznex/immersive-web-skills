"use client";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { newDragState, type Tier } from "@/components/Arena";
import Demo from "@/components/Demos";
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

export default function Page() {
  const [active, setActive] = useState(0);
  /* AUDIT1 CRITICAL: highlight lagged the material by one click because the
     heavy material commit blocked the paint of the selected state. The UI
     tier now flips instantly; the render tier follows two frames later. */
  const [tierUi, setTierUi] = useState<Tier>(2);
  const [tierRender, setTierRender] = useState<Tier>(2);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [scrolled, setScrolled] = useState(false);
  const [barHidden, setBarHidden] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const drag = useRef(newDragState());
  const grab = useRef<{ x: number; t: number; samples: { x: number; t: number }[] } | null>(null);
  const { paused, togglePaused, reduced } = useMotionPrefs();
  const frozen = paused || reduced;

  useEffect(() => {
    setGl(detectGl(window.location.search).mode === "webgl");
  }, []);

  /* Header gets a material once content scrolls under it (AUDIT2: the
     transparent fixed header collided with bench text). The install bar
     steps aside while scrolling down so it never eats the bench, and
     returns on scroll up, at the top, and at the page end. */
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 24);
      if (y < 80 || y > max - 120) setBarHidden(false);
      else if (y > lastY + 6) setBarHidden(true);
      else if (y < lastY - 6) setBarHidden(false);
      lastY = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (tierUi === tierRender) return;
    // Timeout, not double-rAF: a heavy frame (software renderer, glass)
    // can starve rAF for seconds and the material never followed the
    // label (AUDIT2: T0 read wireframe, rendered chrome). 60ms still
    // lets the highlight paint first.
    const id = window.setTimeout(() => setTierRender(tierUi), 60);
    return () => window.clearTimeout(id);
  }, [tierUi, tierRender]);

  const cmd = "npx skills add scorpioboyznex/immersive-web-skills";
  const skill = SKILLS[active];

  const onDown = (e: React.PointerEvent) => {
    if (!gl) return;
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
      <div className="arena" aria-hidden>
        {gl === true
          ? <Arena tier={tierRender} active={active} frozen={frozen} drag={drag} />
          : gl === false
            ? <div className="fallback-wrap"><Fallback2D reason="WebGL off" /></div>
            : null}
      </div>
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <header className={scrolled ? "top scrolled" : "top"}>
        <span className="wordmark">Scorpio Boyz Nex</span>
        <button
          type="button" className="pause" onClick={togglePaused}
          aria-pressed={frozen} disabled={reduced}
          title={reduced ? "Your system asks for reduced motion" : undefined}
        >
          {reduced ? "Motion reduced by system" : paused ? "Resume motion" : "Pause motion"}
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
        {gl && (
          <div className="dim" aria-hidden>
            <span className="dim-label">arc, 9 segments, blade</span>
          </div>
        )}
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
            immersive site. This page is the proof.{" "}
            {gl === false
              ? "3D is off here, so the sting is drawn as a blueprint and every word still reads."
              : "Drag the sting apart, then switch its render tier."}
          </motion.p>
          <div className="tiers" role="group" aria-label="Render tier">
            {TIERS.map((t, i) => (
              <button
                key={t.label}
                type="button"
                aria-pressed={tierUi === i}
                disabled={gl === false}
                className={gl !== false && tierUi === i ? "on" : ""}
                onClick={() => setTierUi(i as Tier)}
              >
                <span className="tier-label">{t.label}</span>
                <span className="tier-name">{t.name}</span>
              </button>
            ))}
          </div>
          <p className="readout" aria-live="polite">
            {gl === false ? (
              "3D off, blueprint shown. Tier switcher disabled, nothing to render."
            ) : (
              <>
                tier {TIERS[tierUi].label} {TIERS[tierUi].name}, dpr capped 1.75,
                pause and <span className="nowrap">?gl=0</span> always available
              </>
            )}
          </p>
        </div>
      </section>

      {/* One bench instead of an index plus nine repeated stations: pick a
          skill, its segment lights on the sting, the bench runs it live. */}
      <section className="bench" aria-label="The nine skills, demonstrated">
        <div className="bench-head">
          <h2>Nine skills, one bench.</h2>
          <p>Select a skill. Its segment lights on the sting, and the bench runs the skill instead of describing it twice.</p>
        </div>
        <div className="bench-grid">
          <div className="index" role="group" aria-label="Choose a skill">
            {SKILLS.map((s, i) => (
              <button
                key={s.name}
                type="button"
                aria-pressed={active === i}
                className={active === i ? "on" : ""}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <span className="index-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="index-name">{s.name}</span>
                <span className="index-spec">{s.spec}</span>
              </button>
            ))}
          </div>
          <article className="demo-panel" aria-live="polite">
            <div className="demo-head">
              <span className="demo-num" aria-hidden>{String(active + 1).padStart(2, "0")}</span>
              <div>
                <h3>{skill.name}</h3>
                <p className="demo-desc">{skill.desc}</p>
              </div>
            </div>
            <div className="demo-body" key={active}>
              <Demo index={active} gl={gl} frozen={frozen} />
            </div>
            <p className="demo-spec">{skill.spec}</p>
          </article>
        </div>
      </section>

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

      <footer className={barHidden ? "install hidden" : "install"}>
        <code>
          <span>npx skills add </span>
          <span>scorpioboyznex/immersive-web-skills</span>
        </code>
        <button
          type="button"
          aria-live="polite"
          onClick={async () => {
            // "Copied" only after the clipboard actually accepted it
            // (AUDIT2: label lied when writeText was denied).
            try {
              if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
              await navigator.clipboard.writeText(cmd);
              setCopyState("copied");
            } catch {
              setCopyState("failed");
            }
            window.setTimeout(() => setCopyState("idle"), 2400);
          }}
        >
          {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy"}
        </button>
      </footer>
    </main>
  );
}
