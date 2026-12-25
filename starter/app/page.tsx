"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Fallback2D from "@/components/Fallback2D";
import { useMotionPrefs } from "@/components/motion-context";
import { newJourney, type Tier } from "@/lib/journey";
import { detectGl } from "@/lib/motion";

const Yard = dynamic(() => import("@/components/Yard"), { ssr: false });

const CMD = "npx skills add scorpioboyznex/immersive-web-skills";
const REPO = "https://github.com/scorpioboyznex/immersive-web-skills";

const STATIONS = [
  {
    group: "Direct", name: "Art direction",
    desc: "Kill the template before code. One sentence that fails the swap test, three live references, one bold decision written down. This yard is the decision: cyberpunk in foggy daylight, not another black void.",
    spec: "Try it: relight the yard. The choice locks.",
  },
  {
    group: "Direct", name: "3D scene",
    desc: "React Three Fiber with a GPU gate, a kill-switch, and one canvas for the whole page. The scene earns its pixels or it does not ship — drag the tail apart, or split it here.",
    spec: "9 segments · 1 canvas · DPR capped 1.75 / 1.5",
  },
  {
    group: "Direct", name: "Motion",
    desc: "Scroll is the story and one gate runs every moving thing. Pause here and the yard obeys everywhere — idle, glide, shader. Reduced-motion writes final values, never half-animations.",
    spec: "motionAllowed({ reduced, paused, hidden })",
  },
  {
    group: "Build", name: "Shaders",
    desc: "Custom light for when materials run out of vocabulary. One authored moment, small uniforms, no decorative noise fields. This one draws the contour lines the audit measures.",
    spec: "Fresnel + contour bands, one uniform clock",
  },
  {
    group: "Build", name: "Performance",
    desc: "Budgets that survive a mid-range phone, not a keynote. Switch the render tier of the whole tail; the frame rate is measured on your GPU, never printed from a report.",
    spec: "Budget targets, not measured results: LCP < 2.0s · CLS < 0.05 · INP < 100ms",
  },
  {
    group: "Build", name: "Mobile 375",
    desc: "Composed for the thumb at 375px, never shrunk from desktop. Drop the phone frame over this scene: on a real phone the camera reframes portrait and the panel becomes a solid sheet.",
    spec: "Touch targets at least 44px · DPR cap 1.5",
  },
  {
    group: "Prove", name: "Taste audit",
    desc: "Real screenshots at 1440 and 375, second eyes, a hard gate. The builder never scores their own work — these are the weights and the gate, not a claimed score.",
    spec: "Gate 7.2 weighted · no axis under 6.8",
  },
  {
    group: "Prove", name: "DESIGN.md",
    desc: "Type, colour, material, and motion written before components. The contract every later decision answers to — these are this page's actual tokens.",
    spec: "Five colours, one accent, one radius",
  },
  {
    group: "Prove", name: "Ship",
    desc: "Deploy, review the live render, fix, redeploy. Only then is it final. A build log is not proof, and neither is a screenshot of localhost.",
    spec: "Desktop and 375px, every deploy",
  },
] as const;

const TIERS: { label: string; name: string; note: string }[] = [
  { label: "T0", name: "Blueprint", note: "wireframe drawing" },
  { label: "T1", name: "Flat matte", note: "no reflections" },
  { label: "T2", name: "Machined steel", note: "dawn environment" },
  { label: "T3", name: "Frosted glass", note: "transmission skin" },
  { label: "T4", name: "Obsidian", note: "blue seams lit" },
];

const GROUNDS = ["Dawn fog", "Paper", "Night ink"] as const;

function InstallCommand({ large = false }: { large?: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className={large ? "install install--large" : "install"}>
      <code>
        <span>npx skills add </span>
        <span>scorpioboyznex/immersive-web-skills</span>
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
  const [ground, setGround] = useState<0 | 1 | 2>(0);
  const [split, setSplit] = useState(false);
  const [shader, setShader] = useState(true);
  const [frame375, setFrame375] = useState(false);
  const [gl, setGl] = useState<boolean | null>(null);
  const [yardReady, setYardReady] = useState(false);
  const [readout, setReadout] = useState({ fps: 0, dpr: 1, software: false });
  const [dark, setDark] = useState(false);
  const [shipDone, setShipDone] = useState<boolean[]>([true, false, false, false]);

  const journey = useRef(newJourney());
  const sections = useRef<(HTMLElement | null)[]>([]);
  const grab = useRef<{ x: number } | null>(null);
  const { paused, togglePaused, reduced } = useMotionPrefs();
  const frozen = paused || reduced;

  useEffect(() => {
    setGl(detectGl(window.location.search).mode === "webgl");
  }, []);

  /* Scroll travel: progress 0 hero · 1–9 stations · 10 finale, from real
     section offsets. The scene damps the camera; stopping scroll stops it. */
  useEffect(() => {
    const onScroll = () => {
      // Keyframes sit at section centres: hero top = 0, station centred = n.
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
      // Rail state from the section whose centre is nearest the viewport
      // centre — deterministic at every scroll position, station 09
      // included (round-1 audit bug: rail said 01 over the Ship card).
      let nearest = 0;
      let best = Infinity;
      centres.forEach((c, idx) => {
        const d = Math.abs(c - y);
        if (d < best) { best = d; nearest = idx; }
      });
      const station = Math.min(8, Math.max(0, nearest - 1));
      journey.current.active = station;
      setActive((prev) => (prev === station ? prev : station));
      const isDark = progress > 9.15;
      setDark((prev) => (prev === isDark ? prev : isDark));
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
    if (ground === 2) setDark(true);
    else if (journey.current.progress <= 9.15) setDark(false);
    journey.current.ground = ground;
    // The shader runs on arrival at station 04 — the frame itself is
    // the proof, not a button the visitor has not pressed yet.
    journey.current.shader = shader && active === 3;
    journey.current.explodeTarget = split ? 1 : 0;
    journey.current.invalidate?.();
  }, [ground, shader, split, active]);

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
      // Belt and braces: the rail can never lag the journey state.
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

  useEffect(() => {
    journey.current.onPick = (station) => goTo(station + 1);
  }, [goTo]);

  /* Horizontal drag on the hero splits the segments; vertical scroll
     stays with the browser (touch-action: pan-y). */
  const onDown = (e: React.PointerEvent) => {
    if (!gl) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX };
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    journey.current.explodeTarget = Math.min(
      1,
      Math.abs(e.clientX - g.x) / 280,
    );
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
            <div className="light-picker" role="group" aria-label="Yard light">
              {GROUNDS.map((label, g) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={ground === g}
                  disabled={gl === false}
                  className={ground === g ? "on" : ""}
                  onClick={() => setGround(g as 0 | 1 | 2)}
                >
                  <span className={`light-chip light-chip--${g}`} aria-hidden />
                  {label}
                </button>
              ))}
            </div>
            <p className="demo-note">
              {gl === false
                ? "3D is off, so the drawing keeps dawn fog. The decision still reads."
                : `Ground locked: ${GROUNDS[ground].toLowerCase()}. One light decision, carried by every station.`}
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
              {split ? "Join the segments" : "Split the segments"}
            </button>
            <p className="demo-note">
              {gl === false
                ? "3D is off — the blueprint shows all nine segments and their seams."
                : "Exploded view along the spine. Clicking any segment travels to its station."}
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
              {shader ? "Shader off" : "Run the shader"}
            </button>
            <p className="demo-note">
              {gl === false
                ? "3D is off, so no shader runs. The fallback is a drawing, not a black box."
                : "The active segment wears fresnel + contour bands. Palette from DESIGN.md tokens, never invented in GLSL."}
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
                  className={gl !== false && tierUi === ti ? "on" : ""}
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
                ? "3D off, blueprint shown. Tier switcher disabled, nothing to render."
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
                <span className="audit-bar" aria-hidden>
                  <span style={{ width: `${weight * 2.5}%` }} />
                </span>
                <strong>{weight}%</strong>
              </div>
            ))}
            <p className="demo-note">
              Awwwards weights. Fundamentals carry 70% — effects without type
              and clarity are shiny slop.
            </p>
          </div>
        );
      case 7:
        return (
          <div className="demo">
            <div className="swatches">
              {(
                [
                  ["fog", "#D9E1EC"],
                  ["paper", "#EFF3F8"],
                  ["ink", "#0B1220"],
                  ["steel", "#46566E"],
                  ["concrete", "#93A3B8"],
                  ["lamp", "#1E6BFF"],
                ] as const
              ).map(([name, hex]) => (
                <span className="swatch" key={name}>
                  <span
                    className="swatch-chip"
                    style={{ background: hex }}
                    aria-hidden
                  />
                  {name}
                  <br />
                  {hex}
                </span>
              ))}
            </div>
            <p className="specimen">
              Archivo condensed carries the yard signage; the grotesk body
              stays quiet. Glow stays under ten percent of the surface.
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
                <span className="ship-num" aria-hidden>{si + 1}</span>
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
          </div>
        );
    }
  };

  return (
    <main className={`${gl === false ? "gl0" : ""} ${dark ? "is-dark" : ""}`}>
      {/* One fixed yard behind everything; silhouette poster paints first. */}
      <div className="yard" aria-hidden>
        {gl === true ? (
          <>
            <div className={yardReady ? "poster poster--gone" : "poster"}>
              <Fallback2D poster />
            </div>
            <div
              className="yard-canvas"
              ref={(el) => {
                if (el && !yardReady) {
                  const check = () => {
                    if (el.querySelector("canvas")) setYardReady(true);
                    else window.setTimeout(check, 120);
                  };
                  check();
                }
              }}
            >
              <Yard journey={journey} frozen={frozen} tier={tierRender} />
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
        <span className="wordmark">immersive-web-skills</span>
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
            {reduced ? "Motion reduced" : paused ? "Resume" : "Pause"}
            <span className="top-btn-wide">{" motion"}</span>
          </button>
          <a className="top-btn" href={REPO}>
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

      <nav className="rail" aria-label="Stations">
        {STATIONS.map((s, i) => (
          <button
            key={s.name}
            type="button"
            className={active === i ? "rail-btn on" : "rail-btn"}
            aria-label={`Station ${i + 1}: ${s.name}`}
            aria-current={active === i ? "true" : undefined}
            onClick={() => goTo(i + 1)}
          >
            <span className="rail-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="rail-tick" aria-hidden />
          </button>
        ))}
        <span className="rail-count" aria-hidden>
          {String(active + 1).padStart(2, "0")} / 09
        </span>
      </nav>

      <section
        className="hero"
        ref={(el) => { sections.current[0] = el; }}
      >
        <div
          className="drag-layer"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          aria-hidden
        />
        <div className="hero-copy">
          <h1>A 3D website that survives a phone.</h1>
          <p className="lede">
            Nine lean skills teach any AI to art-direct, build, and audit an
            immersive site. This page is the proof: scroll to travel the
            tail, one segment per skill.
          </p>
          <InstallCommand />
          <p className="hero-hint">
            {gl === false
              ? "3D is off here — the whole machine is a technical drawing and every word still reads. "
              : "Drag the tail sideways to split it. "}
            Scroll: 01 → 09, then the sting plants the command.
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
          className={`station ${i % 2 === 0 ? "station--left" : "station--right"} station--v${i % 3} station--s${i}${i === 3 || i === 8 ? " station--dark" : ""}`}
          aria-label={`Station ${i + 1}: ${s.name}`}
          ref={(el) => { sections.current[i + 1] = el; }}
        >
          <article className="panel">
            <div className="panel-head">
              <span className="panel-num" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h2>{s.name}</h2>
                <p className="panel-group">
                  {s.group} — station {i + 1} of nine
                </p>
              </div>
            </div>
            <p className="panel-desc">{s.desc}</p>
            {demo(i)}
            <p className="panel-spec">{s.spec}</p>
          </article>
        </section>
      ))}

      <section
        className="finale"
        ref={(el) => { sections.current[10] = el; }}
        aria-label="Install"
      >
        <div className="finale-copy">
          <h2>Plant the command.</h2>
          <p>
            Claude, Codex, Cursor, Antigravity, Copilot, Gemini. One command,
            nine skills, art direction first. This starter is MIT; GSAP, used
            by the motion skill, is under GreenSock&rsquo;s Standard License,
            not MIT.
          </p>
          <InstallCommand large />
          <a className="repo" href={REPO}>
            github.com/scorpioboyznex/immersive-web-skills
          </a>
        </div>
      </section>

      <footer className="footer">
        <p className="footer-mark" aria-hidden>
          immersive-web-skills
        </p>
        <div className="footer-row">
          <span>Scorpio Boyz Nex — Silent. Loyal. Next.</span>
          <span className="footer-links">
            <a href={REPO}>GitHub</a>
            <a href="/llms.txt">llms.txt</a>
            <a href="/?gl=0">?gl=0 blueprint</a>
          </span>
        </div>
      </footer>
    </main>
  );
}
