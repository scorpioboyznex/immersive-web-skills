import CommandBar from "@/components/CommandBar";
import HeroStage from "@/components/HeroStage";
import PauseButton from "@/components/PauseButton";

const INSTALL =
  "npx skills add scorpioboyznex/immersive-web-skills --skill immersive-web -a claude-code -a codex -a cursor -y";

const SKILLS = [
  {
    n: "01",
    name: "art-direction",
    desc: "Three live references, a one-sentence concept that can fail, and one bold decision a template would never take — before any code.",
    tag: "foundation",
  },
  {
    n: "02",
    name: "3d-scene-r3f",
    desc: "React Three Fiber scenes with real PBR material, in-scene lighting, a GPU gate, and a ?gl=0 kill-switch. The knot above is its homework.",
    tag: "tier 2",
  },
  {
    n: "03",
    name: "motion-gsap",
    desc: "A written motion score: entrance, hover, state change. One motionAllowed gate, a pause button, reduced-motion respected.",
    tag: "tiers 0–3",
  },
  {
    n: "04",
    name: "shader-ogl",
    desc: "Lightweight OGL shader backdrops when a full scene is overkill — with licence-clean shader sources only.",
    tag: "tier 1",
  },
  {
    n: "05",
    name: "performance-budget",
    desc: "LCP under 2.0s, CLS under 0.05, INP under 100ms, 2.5MB landing budget. Effects that break the budget do not ship.",
    tag: "gate",
  },
  {
    n: "06",
    name: "mobile-375",
    desc: "375px is a composition, not a shrink: rethought order, thumb zone, 44px targets, WebGL that degrades instead of dying.",
    tag: "gate",
  },
  {
    n: "07",
    name: "taste-audit",
    desc: "Screenshot the real render at 1440 and 375, score it like an Awwwards jury, fix, re-shoot. Two rounds minimum.",
    tag: "gate",
  },
  {
    n: "08",
    name: "design-md-generator",
    desc: "Writes the DESIGN.md contract first: display type with character, five colours plus one accent, one radius language.",
    tag: "foundation",
  },
  {
    n: "09",
    name: "ship-vercel",
    desc: "GitHub repo, Vercel deploy, live-render audit, fix, redeploy — until the deployed page passes, not the localhost one.",
    tag: "ship",
  },
] as const;

const TIERS = [
  {
    tier: "0",
    stack: "Type + CSS only",
    when: "The concept carries it. Four of twelve measured Awwwards winners shipped with no WebGL at all.",
    cost: "0 KB GL",
  },
  {
    tier: "1",
    stack: "OGL shader backdrop",
    when: "Atmosphere behind editorial layout. One quad, one fragment shader, strict DPR cap.",
    cost: "~30 KB",
  },
  {
    tier: "2",
    stack: "R3F scene inside the UI",
    when: "A product, object, or figure the page is about — like the knot on this page. GPU-gated, kill-switch included.",
    cost: "lazy chunk",
  },
  {
    tier: "3",
    stack: "Vanilla three.js, full canvas",
    when: "Games and tools where the canvas is the product and the DOM is chrome around it.",
    cost: "the page",
  },
  {
    tier: "4",
    stack: "WebGPU experiment",
    when: "Only behind feature detection with a tier-2 fallback. Never the only path to the content.",
    cost: "gated",
  },
] as const;

const RUBRIC = [
  { axis: "Design", weight: "40", note: "type, grid, colour — one art director's hand" },
  { axis: "Usability", weight: "30", note: "a stranger gets it in five seconds, on a phone" },
  { axis: "Creativity", weight: "20", note: "a decision a template would not take" },
  { axis: "Content", weight: "10", note: "specific, honest, no filler metrics" },
] as const;

export default function Page() {
  return (
    <>
      <a className="skip-link" href="#index">
        Skip to the skills index
      </a>

      <header className="topbar">
        <a className="wordmark" href="#top" aria-label="immersive-web-skills, back to top">
          immersive—web<span className="wordmark-slash">/</span>skills
        </a>
        <nav className="topnav" aria-label="Sections">
          <a href="#index">Index</a>
          <a href="#tiers">Tiers</a>
          <a href="#audit">Audit</a>
          <a href="#install">Install</a>
        </nav>
        <div className="topbar-actions">
          <PauseButton />
          <a
            className="gh-link"
            href="https://github.com/scorpioboyznex/immersive-web-skills"
          >
            GitHub
          </a>
        </div>
      </header>

      <main id="top">
        {/* ------------------------------------------------ hero */}
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker rise" style={{ animationDelay: "0ms" }}>
              Nine skills, one starter — audited on the render, not the report.
            </p>
            <h1 id="hero-title" className="hero-title rise" style={{ animationDelay: "70ms" }}>
              Vibe code a 3D website that{" "}
              <em>survives</em> a phone.
            </h1>
            <p className="hero-lede rise" style={{ animationDelay: "140ms" }}>
              immersive-web-skills teaches any AI the whole discipline:
              art direction before code, a real 3D scene with GPU gates,
              a 375px mobile standard, and a taste audit judged on the
              rendered page — not on its own checklist. This page is built
              with it, so you can inspect the proof instead of the promise.
            </p>
            <div className="rise" style={{ animationDelay: "210ms" }}>
              <CommandBar command={INSTALL} label="hero" />
            </div>
            <ul className="hero-meta rise" style={{ animationDelay: "280ms" }}>
              <li>
                <strong>09</strong> skills, lean
              </li>
              <li>
                <strong>0–4</strong> GL tiers
              </li>
              <li>
                <strong>375px</strong> gate
              </li>
              <li>
                <strong>≥7.2</strong> audit gate
              </li>
            </ul>
          </div>

          <HeroStage />
        </section>

        {/* ------------------------------------------------ index */}
        <section id="index" className="section" aria-labelledby="index-title">
          <div className="section-head">
            <h2 id="index-title" className="section-title">
              The index
            </h2>
            <p className="section-note">
              Not a catalogue of hundreds. Nine skills, each with one job,
              ordered the way a build actually runs — concept first,
              ship last. A lean set is chosen correctly more often than a
              giant one.
            </p>
          </div>
          <ol className="index-list">
            {SKILLS.map((s) => (
              <li key={s.n} className="index-row">
                <span className="index-num">{s.n}</span>
                <h3 className="index-name">{s.name}</h3>
                <p className="index-desc">{s.desc}</p>
                <span className="index-tag">{s.tag}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* ------------------------------------------------ tiers */}
        <section id="tiers" className="section" aria-labelledby="tiers-title">
          <div className="section-head">
            <h2 id="tiers-title" className="section-title">
              Pick the lightest tier that carries the idea
            </h2>
            <p className="section-note">
              Most immersive pages die from reaching for tier 3 on a
              tier-1 idea. The starter defaults to no 3D at all and earns
              its way up — every tier above 0 ships with a fallback that
              still reads as design, like the blueprint drawing behind{" "}
              <code>?gl=0</code> on this page.
            </p>
          </div>
          <div className="tier-table" role="table" aria-label="WebGL tiers">
            {TIERS.map((t) => (
              <div key={t.tier} className="tier-row" role="row">
                <span className="tier-num" role="cell">
                  T{t.tier}
                </span>
                <h3 className="tier-stack" role="cell">
                  {t.stack}
                </h3>
                <p className="tier-when" role="cell">
                  {t.when}
                </p>
                <span className="tier-cost" role="cell">
                  {t.cost}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------ audit */}
        <section id="audit" className="section" aria-labelledby="audit-title">
          <div className="section-head">
            <h2 id="audit-title" className="section-title">
              Judged on the render, not the report
            </h2>
            <p className="section-note">
              Skill 07 screenshots the real page at 1440px and 375px and
              scores it on the Awwwards rubric. The gate to call anything
              premium: weighted score at least <strong>7.2</strong>, no
              axis under <strong>6.8</strong>, two fix-and-re-shoot rounds
              minimum. Process compliance is not evidence of taste.
            </p>
          </div>
          <div className="rubric">
            {RUBRIC.map((r) => (
              <div key={r.axis} className="rubric-cell">
                <p className="rubric-weight">
                  {r.weight}
                  <span className="rubric-pct">%</span>
                </p>
                <h3 className="rubric-axis">{r.axis}</h3>
                <p className="rubric-note">{r.note}</p>
              </div>
            ))}
          </div>
          <ul className="audit-rules">
            <li>Hard bans fail the audit outright: emoji icons, pill buttons everywhere, glow on every card, the white-line/cyan-line headline.</li>
            <li>Glow is rationed to a tenth of the surface. One blue lamp, like the one lighting the knot above.</li>
            <li>Every number on the page must be checkable. No invented metrics, testimonials, or star counts.</li>
          </ul>
        </section>

        {/* ------------------------------------------------ install */}
        <section id="install" className="section section--install" aria-labelledby="install-title">
          <div className="section-head">
            <h2 id="install-title" className="section-title">
              Install it into your AI
            </h2>
            <p className="section-note">
              One command for Claude Code, Codex, and Cursor. The skills
              land in the shared <code>.agents/skills</code> folder, so
              other agents that read the standard pick them up too.
            </p>
          </div>
          <CommandBar command={INSTALL} label="install" />
          <div className="install-alts">
            <p>
              <span className="install-alt-label">GitHub CLI</span>
              <code>gh skill install scorpioboyznex/immersive-web-skills</code>
            </p>
            <p>
              <span className="install-alt-label">No installer</span>
              <code>git clone https://github.com/scorpioboyznex/immersive-web-skills</code>
            </p>
            <p>
              <span className="install-alt-label">This starter</span>
              <code>cd immersive-web-skills/starter &amp;&amp; npm install &amp;&amp; npm run dev</code>
            </p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p className="footer-word" aria-hidden="true">
          IMMERSIVE
        </p>
        <div className="footer-row">
          <p>
            immersive-web-skills — a Scorpio Boyz Nex open-source project.
            Silent. Loyal. Next.
          </p>
          <p className="footer-legal">
            Starter MIT. three.js / R3F / drei MIT. GSAP is under
            GreenSock&rsquo;s Standard License, not MIT — skill 03 says so
            wherever it matters.
          </p>
        </div>
      </footer>
    </>
  );
}
