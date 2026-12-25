"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Fallback2D from "@/components/Fallback2D";
import Logo from "@/components/Logo";
import { useMotionPrefs } from "@/components/motion-context";
import { newJourney, type Pattern, type Tier } from "@/lib/journey";
import { detectGl } from "@/lib/motion";

const Loom = dynamic(() => import("@/components/Loom"), { ssr: false });

const CMD = "npx skills add scorpioboyznex/immersive-web-skills";
const REPO = "https://github.com/scorpioboyznex/immersive-web-skills";

const STATIONS = [
  {
    group: "Direct", name: "Art direction", skill: "01-art-direction",
    desc: "Kill the template before code. One sentence that fails the swap test, three live references, one bold decision written down. Here the decision is a loom: the website is woven as cloth, never shown in a browser mockup.",
    spec: "Try it: change the weave. Plain, twill, satin — the pattern locks.",
  },
  {
    group: "Direct", name: "3D scene", skill: "02-3d-scene-r3f",
    desc: "React Three Fiber with a GPU gate, a kill-switch, and one canvas for the whole page. Every thread, bolt, and hole is procedural — no model files. Pull the loom apart, or explode it here.",
    spec: "9 bands · 1 canvas · DPR capped 1.75 / 1.5",
  },
  {
    group: "Direct", name: "Motion", skill: "03-motion-gsap",
    desc: "Scroll is the shuttle pass and one gate runs every moving thing. Pause here and the loom obeys everywhere — idle, glide, shader. Reduced-motion writes final values, never half-animations.",
    spec: "motionAllowed({ reduced, paused, hidden })",
  },
  {
    group: "Build", name: "Shaders", skill: "04-shader-ogl",
    desc: "Custom light for when materials run out of vocabulary. The cloth itself is a weave shader; this pass draws contour lines and iridescence across the band being woven.",
    spec: "Weave maths + contour bands, one uniform clock",
  },
  {
    group: "Build", name: "Performance", skill: "05-performance-budget",
    desc: "Budgets that survive a mid-range phone, not a keynote. Switch the render tier of the whole loom; the frame rate is measured on your GPU, never printed from a report.",
    spec: "Budget targets, not measured results: LCP < 2.0s · CLS < 0.05 · INP < 100ms",
  },
  {
    group: "Build", name: "Mobile 375", skill: "06-mobile-375",
    desc: "Composed for the thumb at 375px, never shrunk from desktop. Cloth folds instead of breaking: drop the phone frame over this scene, then open it on a real phone — portrait is the composition.",
    spec: "Touch targets at least 44px · DPR cap 1.5",
  },
  {
    group: "Prove", name: "Taste audit", skill: "07-taste-audit",
    desc: "Real screenshots at 1440 and 375, second eyes, a hard gate. The builder never scores their own work — these are the tension weights and the gate, not a claimed score.",
    spec: "Gate 7.2 weighted · no axis under 6.8",
  },
  {
    group: "Prove", name: "DESIGN.md", skill: "08-design-md-generator",
    desc: "Type, colour, material, and motion written before components — the pattern card every later pass answers to. These are this page's actual tokens, woven in as the label.",
    spec: "Five colours, one accent, one radius",
  },
  {
    group: "Prove", name: "Ship", skill: "09-ship-vercel",
    desc: "Deploy, review the live render, fix, redeploy. Only then is it final. A build log is not proof, and neither is a screenshot of localhost. Fill the holes, then cut the cloth free.",
    spec: "Desktop and 375px, every deploy",
  },
] as const;

const TIERS: { label: string; name: string; note: string }[] = [
  { label: "T0", name: "Blueprint", note: "wireframe drawing" },
  { label: "T1", name: "Flat matte", note: "no reflections" },
  { label: "T2", name: "Black steel", note: "machined frame, woven cloth" },
  { label: "T3", name: "Frosted glass", note: "smoked, translucent" },
  { label: "T4", name: "Obsidian", note: "blue seams lit" },
];

const PATTERNS = ["Plain", "Twill", "Satin"] as const;

function InstallLabel({ large = false }: { large?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className={large ? "label label--large" : "label"}>
      <Logo size={large ? 40 : 30} tone="ink" />
      <code>
        <span>npx skills add </span>
        <span>scorpioboyznex/</span>
        <span>immersive-web-skills</span>
      </code>
      <button
        type="button"
        aria-live="polite"
        onClick={async () => {
          // "Copied" only after the clipboard actually accepted it.
          try {
            if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
            await navigator.clipboard.writeText(CMD);
            setState("copied");
          } catch {
            setState("failed");
          }
          window.setTimeout(() => setState("idle"), 2400);
        }}
      >
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : "Copy"}
      </button>
    </div>
  );
}

export default function Page() {
  const [active, setActive] = useState(0);
  const [tierUi, setTierUi] = useState<Tier>(2);
  const [tierRender, setTierRender] = useState<Tier>(2);
  const [pattern, setPattern] = useState<Pattern>(1);
  const [split, setSplit] = useState(false);
  const [shader, setShader] = useState(true);
  const [frame375, setFrame375] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const [loomReady, setLoomReady] = useState(false);
  const [readout, setReadout] = useState({ fps: 0, dpr: 1, software: false });
  const [shipDone, setShipDone] = useState<boolean[]>([false, false, false, false]);

  const journey = useRef(newJourney());
  const sections = useRef<(HTMLElement | null)[]>([]);
  const grab = useRef<{ x: number } | null>(null);
  const { paused, togglePaused, reduced } = useMotionPrefs();
  const frozen = paused || reduced;

  useEffect(() => {
    setGl(detectGl(window.location.search).mode === "webgl");
  }, []);

  /* Scroll travel: progress 0 hero · 1–9 passes · 10 finale, from real
     section offsets. The scene damps the camera; stopping scroll stops it. */
  useEffect(() => {
    const onScroll = () => {
      const centres = sections.current.map(
        (el) => (el?.offsetTop ?? 0) + (el?.offsetHeight ?? 0) / 2,
      );
      const y = window.scrollY + window.innerHeight / 2;
      let progress = 10;
      if (y <= centres[0]) progress = 0;
      else
        for (let i = 0; i < centres.length - 1; i++) {
          if (y < centres[i + 1]) {
            const span = Math.max(1, centres[i + 1] - centres[i]);
            progress = i + Math.min(1, Math.max(0, (y - centres[i]) / span));
            break;
          }
        }
      journey.current.progress = progress;
      let nearest = 0;
      let best = Infinity;
      centres.forEach((c, idx) => {
        const d = Math.abs(c - y);
        if (d < best) { best = d; nearest = idx; }
      });
      const station = Math.min(8, Math.max(0, nearest - 1));
      journey.current.active = station;
      setActive((prev) => (prev === station ? prev : station));
      journey.current.invalidate?.();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  /* Tier highlight flips instantly; the material follows 60ms later so a
     heavy frame can never make the label lie (audit lesson, kept). */
  useEffect(() => {
    if (tierUi === tierRender) return;
    const id = window.setTimeout(() => setTierRender(tierUi), 60);
    return () => window.clearTimeout(id);
  }, [tierUi, tierRender]);

  useEffect(() => {
    journey.current.pattern = pattern;
    // The shader runs on arrival at station 04 — the band itself is
    // the proof, not a button the visitor has not pressed yet.
    journey.current.shader = shader && active === 3;
    journey.current.explodeTarget = split ? 1 : 0;
    journey.current.tier = tierRender;
    journey.current.invalidate?.();
  }, [pattern, shader, split, active, tierRender]);

  /* Live FPS/DPR readout for station 05, sampled from the scene. */
  useEffect(() => {
    if (!gl) return;
    const id = window.setInterval(() => {
      setReadout((prev) =>
        prev.fps === journey.current.fps &&
        prev.dpr === journey.current.dpr &&
        prev.software === journey.current.software
          ? prev
          : {
              fps: journey.current.fps,
              dpr: journey.current.dpr,
              software: journey.current.software,
            },
      );
      setActive((prev) =>
        prev === journey.current.active ? prev : journey.current.active,
      );
    }, 600);
    return () => window.clearInterval(id);
  }, [gl]);

  const goTo = useCallback(
    (index: number) => {
      sections.current[index]?.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
    },
    [reduced],
  );

  /* Horizontal drag on the hero pulls the loom layers apart; vertical
     scroll stays with the browser (touch-action: pan-y). Pointer x also
     leans the blue thread — a force, not a cursor replacement. */
  const onDown = (e: React.PointerEvent) => {
    if (!gl) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX };
  };
  const onMove = (e: React.PointerEvent) => {
    journey.current.pointerX = Math.max(
      -1,
      Math.min(1, (e.clientX / window.innerWidth) * 2 - 1),
    );
    const g = grab.current;
    if (g) {
      journey.current.explodeTarget = Math.min(1, Math.abs(e.clientX - g.x) / 280);
    }
    journey.current.invalidate?.();
  };
  const onUp = () => {
    grab.current = null;
    journey.current.explodeTarget = split ? 1 : 0;
    journey.current.invalidate?.();
  };

  const demo = (i: number) => {
    switch (i) {
      case 0:
        return (
          <div className="demo">
            <div className="choice-row" role="group" aria-label="Weave pattern">
              {PATTERNS.map((label, p) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={pattern === p}
                  disabled={gl === false}
                  className={pattern === p ? "choice on" : "choice"}
                  onClick={() => setPattern(p as Pattern)}
                >
                  <span className={`weave-chip weave-chip--${p}`} aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <p className="demo-note">
              {gl === false
                ? "Weave locked in elevation — the drawing keeps its hatching. The decision still reads."
                : `Pattern locked: ${PATTERNS[pattern].toLowerCase()}. One weave decision, carried by every band.`}
            </p>
          </div>
        );
      case 1:
        return (
          <div className="demo">
            <button
              type="button"
              className={split ? "btn on" : "btn"}
              aria-pressed={split}
              disabled={gl === false}
              onClick={() => setSplit(!split)}
            >
              {split ? "Reassemble the loom" : "Explode the loom"}
            </button>
            <p className="demo-note">
              {gl === false
                ? "3D is off — the elevation shows frame, warp, cloth, and card in one drawing."
                : "Frame, warp, cloth, and pattern card separate along their axes. One canvas, instanced threads."}
            </p>
          </div>
        );
      case 2:
        return (
          <div className="demo">
            <button
              type="button"
              className={frozen ? "btn on" : "btn"}
              aria-pressed={frozen}
              disabled={reduced}
              onClick={togglePaused}
            >
              {reduced
                ? "Motion reduced by your system"
                : paused
                  ? "Resume motion"
                  : "Pause motion"}
            </button>
            <p className="demo-note">
              {frozen
                ? "Gate closed: idle, glide, and shader are off. Scroll still travels — that is navigation, not decoration."
                : "Gate open. One switch in the header, the same switch here — no moving thing escapes it."}
            </p>
          </div>
        );
      case 3:
        return (
          <div className="demo">
            <button
              type="button"
              className={shader ? "btn on" : "btn"}
              aria-pressed={shader}
              disabled={gl === false}
              onClick={() => setShader(!shader)}
            >
              {shader ? "Shader: on — tap to turn off" : "Shader: off — tap to run"}
            </button>
            <p className="demo-note">
              {gl === false
                ? "3D is off, so no shader runs. The fallback is a drawing, not a black box."
                : "Contour bands and iridescence across the active band. Palette from DESIGN.md tokens, never invented in GLSL."}
            </p>
          </div>
        );
      case 4:
        return (
          <div className="demo">
            <div className="tiers" role="group" aria-label="Render tier">
              {TIERS.map((t, ti) => (
                <button
                  key={t.label}
                  type="button"
                  aria-pressed={tierUi === ti}
                  disabled={gl === false}
                  className={gl !== false && tierUi === ti ? "tier on" : "tier"}
                  onClick={() => setTierUi(ti as Tier)}
                >
                  <span className={`tier-chip tier-chip--${ti}`} aria-hidden />
                  <span className="tier-label">{t.label}</span>
                  <span className="tier-name">{t.name}</span>
                  <span className="tier-note">{t.note}</span>
                </button>
              ))}
            </div>
            <p className="readout" aria-live="polite">
              {gl === false
                ? "3D off, elevation shown. Tier switcher disabled, nothing to render."
                : readout.software
                  ? `tier ${TIERS[tierUi].label} ${TIERS[tierUi].name.toLowerCase()} · software renderer here, so no fps is claimed · dpr ${readout.dpr.toFixed(2)}`
                  : readout.fps >= 24
                    ? `tier ${TIERS[tierUi].label} ${TIERS[tierUi].name.toLowerCase()} · ${readout.fps} fps measured on your GPU · dpr ${readout.dpr.toFixed(2)}`
                    : readout.fps > 0
                      ? `tier ${TIERS[tierUi].label} ${TIERS[tierUi].name.toLowerCase()} · under 24 fps on this device — drop a tier · dpr ${readout.dpr.toFixed(2)}`
                      : `tier ${TIERS[tierUi].label} ${TIERS[tierUi].name.toLowerCase()} · measuring frame rate · dpr ${readout.dpr.toFixed(2)}`}
            </p>
            <p className="demo-note">?gl=0 always works — the drawing is the floor, not an error.</p>
          </div>
        );
      case 5:
        return (
          <div className="demo">
            <button
              type="button"
              className={frame375 ? "btn on" : "btn"}
              aria-pressed={frame375}
              onClick={() => setFrame375(!frame375)}
            >
              {frame375 ? "Remove the 375 frame" : "Drop the 375 frame"}
            </button>
            <p className="demo-note">
              The frame is 375 CSS pixels wide, exactly. Inside it, this page
              keeps one action per screen and targets of at least 44px.
            </p>
          </div>
        );
      case 6:
        return (
          <div className="demo">
            {(
              [
                ["Design", 40],
                ["Usability", 30],
                ["Creativity", 20],
                ["Content", 10],
              ] as const
            ).map(([label, weight]) => (
              <div className="audit-row" key={label}>
                <span>{label}</span>
                <span className="audit-thread" aria-hidden>
                  <span style={{ width: `${weight * 2.5}%` }} />
                  <i />
                </span>
                <strong>{weight}%</strong>
              </div>
            ))}
            <p className="demo-note">
              Awwwards weights as thread tension. Fundamentals carry 70% —
              effects without type and clarity are shiny slop.
            </p>
          </div>
        );
      case 7:
        return (
          <div className="demo">
            <div className="swatches">
              {(
                [
                  ["ink", "#070B12"],
                  ["graphite", "#131B28"],
                  ["bone", "#EDE8DC"],
                  ["silver", "#9AA7B8"],
                  ["steel", "#5B6B82"],
                  ["thread", "#2E7CF6"],
                ] as const
              ).map(([name, hex]) => (
                <span className="swatch" key={name}>
                  <span className="swatch-chip" style={{ background: hex }} aria-hidden />
                  {name}
                  <br />
                  {hex}
                </span>
              ))}
            </div>
            <p className="specimen">
              Bricolage Grotesque carries the signage, Fraunces italic signs one word per headline, Archivo stays quiet.
              The blue thread stays under ten percent of the surface.
            </p>
          </div>
        );
      default:
        return (
          <div className="demo">
            {[
              "Deploy to a real URL",
              "Screenshot the live render, 1440 + 375",
              "Fix what the screenshots show",
              "Redeploy, review again — then final",
            ].map((step, si) => (
              <label className="ship-step" key={step}>
                <span className={shipDone[si] ? "ship-hole done" : "ship-hole"} aria-hidden />
                <input
                  type="checkbox"
                  checked={shipDone[si]}
                  onChange={() =>
                    setShipDone((prev) =>
                      prev.map((v, vi) => (vi === si ? !v : v)),
                    )
                  }
                />
                <span>{step}</span>
              </label>
            ))}
            <p className="demo-note">
              Tap each hole to check it off — deploy, screenshot, fix,
              redeploy. The loop is the checklist.
            </p>
          </div>
        );
    }
  };

  return (
    <main className={gl === false ? "gl0" : ""}>
      {/* One fixed loom behind everything; elevation poster paints first. */}
      <div className="stage" aria-hidden>
        {gl === true ? (
          <>
            <div className={loomReady ? "poster poster--gone" : "poster"}>
              <Fallback2D poster />
            </div>
            <div
              className="stage-canvas"
              ref={(el) => {
                if (el && !loomReady) {
                  const check = () => {
                    if (el.querySelector("canvas")) setLoomReady(true);
                    else window.setTimeout(check, 120);
                  };
                  check();
                }
              }}
            >
              <Loom journey={journey} frozen={frozen} tier={tierRender} />
            </div>
          </>
        ) : gl === false ? (
          <div className="fallback-wrap">
            <Fallback2D active={active} />
          </div>
        ) : (
          <div className="fallback-wrap">
            <Fallback2D poster />
          </div>
        )}
      </div>
      <div className="grain" aria-hidden />
      {frame375 && (
        <div className="frame375" aria-hidden>
          <span>375</span>
        </div>
      )}

      <header className="top">
        <span className="wordmark">
          <Logo size={30} />
          immersive-web-skills
        </span>
        <nav className="top-actions" aria-label="Page">
          <button
            type="button"
            className="top-btn"
            onClick={togglePaused}
            aria-pressed={frozen}
            aria-label={reduced ? "Motion reduced by your system" : paused ? "Resume motion" : "Pause motion"}
            disabled={reduced}
            title={reduced ? "Your system asks for reduced motion" : undefined}
          >
            <span className={frozen ? "motion-dot" : "motion-dot on"} aria-hidden />
            {reduced ? "Motion reduced" : paused ? "Motion off" : "Motion on"}
          </button>
          <a className="top-btn top-btn--gh" href={REPO}>
            GitHub
          </a>
          <button
            type="button"
            className="top-btn top-btn--solid"
            onClick={() => goTo(10)}
          >
            Install
          </button>
        </nav>
      </header>

      {/* Rail = the pattern card: nine holes filling blue as you weave. */}
      <nav className="rail" aria-label="Stations">
        {STATIONS.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className={active === i ? "rail-btn on" : i < active ? "rail-btn done" : "rail-btn"}
            aria-label={`Station ${i + 1}: ${s.name}`}
            title={`${String(i + 1).padStart(2, "0")} · ${s.name} — ${s.skill}`}
            aria-current={active === i ? "true" : undefined}
            onClick={() => goTo(i + 1)}
          >
            <span className="rail-hole" aria-hidden />
            <span className="rail-num">{String(i + 1).padStart(2, "0")} · {s.name}</span>
          </button>
        ))}
        <span className="rail-count" aria-hidden>
          {String(active + 1).padStart(2, "0")} / 09 · {STATIONS[active].name}
        </span>
      </nav>

      <section className="hero" ref={(el) => { sections.current[0] = el; }}>
        <div
          className="drag-layer"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-hidden
        />
        <div className="hero-copy">
          <h1>
            <span>Weave a</span>
            <span>website</span>
            <span>in <em className="accent-serif">space.</em></span>
          </h1>
          <p className="lede">
            Nine skills. Any AI. One pattern card. Scroll runs the shuttle:
            each pass weaves one skill into the cloth, until the label is
            the install command.
          </p>
          <InstallLabel />
          <p className="hero-hint">
            {gl === false
              ? "3D is off here — the loom is a technical elevation and every word still reads. "
              : "Drag sideways to pull the loom apart. "}
            Scroll: nine passes, then cut it free.
          </p>
        </div>
        <div className="scroll-cue" aria-hidden>
          <span>Scroll</span>
          <span className="scroll-cue-line" />
          <span>01 → 09</span>
        </div>
      </section>

      {STATIONS.map((s, i) => (
        <section
          key={s.name}
          className={`station ${i % 2 === 0 ? "station--left" : "station--right"}`}
          aria-label={`Station ${i + 1}: ${s.name}`}
          ref={(el) => { sections.current[i + 1] = el; }}
        >
          <span className="station-ghost" aria-hidden>
            {String(i + 1).padStart(2, "0")}
          </span>
          <article className="station-copy">
            <p className="station-group">
              {s.group} — pass {i + 1} of nine
            </p>
            <h2>{s.name}</h2>
            <p className="station-skill">skills/{s.skill}/SKILL.md</p>
            <p className="station-desc">{s.desc}</p>
            {demo(i)}
            <p className="station-spec">{s.spec}</p>
          </article>
        </section>
      ))}

      <section
        className="finale"
        ref={(el) => { sections.current[10] = el; }}
        aria-label="Install"
      >
        <div className="finale-copy">
          <Logo size={54} />
          <h2>Cut it <em className="accent-serif">free.</em></h2>
          <p>
            Claude, Codex, Cursor, Antigravity, Copilot, Gemini. One pattern
            card, nine skills, art direction first. This starter is MIT;
            GSAP, used by the motion skill, is under GreenSock&rsquo;s
            Standard License, not MIT.
          </p>
          <ol className="finale-skills" aria-label="The nine skills">
            {STATIONS.map((s, i) => (
              <li key={s.skill}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {s.skill.slice(3)}
              </li>
            ))}
          </ol>
          <InstallLabel large />
          <a className="repo" href={REPO}>
            github.com/scorpioboyznex/<wbr />immersive-web-skills
          </a>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-index">
          <Logo size={72} />
          <ol>
            {STATIONS.map((s, i) => (
              <li key={s.name}>
                <button type="button" onClick={() => goTo(i + 1)}>
                  <span>{String(i + 1).padStart(2, "0")}</span> {s.name}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <p className="footer-mark" aria-hidden>
          immersive-web-skills
        </p>
        <div className="footer-row">
          <span>Scorpio Boyz Nex — Silent. Loyal. Next.</span>
          <span className="footer-links">
            <a href={REPO}>GitHub</a>
            <a href="/llms.txt">llms.txt</a>
            <a href="/?gl=0">?gl=0 elevation</a>
          </span>
        </div>
      </footer>
    </main>
  );
}
