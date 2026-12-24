# DESIGN.md — immersive-web-skills starter / showcase

## Concept (one sentence, allowed to fail)
A machinist's blueprint table at night: one machined sting — nine lathe-turned
vertebrae with collar seams on a scorpion-tail arc, tapering exponentially to a
flattened blade — stands on a thin plinth over a reflective ruled disc under a
single cold blue lamp, and everything else on the page is ink, hairlines, and
tabular numbers.

Swap test: this sentence cannot describe a SaaS dashboard, a portfolio, or a
crypto landing page without changing. Material = brushed dark steel + graph
paper. Light = one blue source, rationed. Forbidden = pill buttons, glowing
cards, gradient washes, emoji icons, a second accent colour.

## The bold decision
The product is the hero and it is *measured*, not decorated: a dimension line
with ticks and a rotated label runs beside the sting on desktop, real readouts
(tier, DPR cap, kill-switch state) print under the tier switcher like a
technical drawing, and the 2D fallback is a fully dimensioned blueprint. A template would centre a
glowing blob behind a headline; this page annotates its own scene and shows
the gates that keep it alive on a phone. The headline is set in a light serif
against mono data — no white-line/cyan-line split, ever.

Three things deliberately NOT done (that a template would do):
1. No 3-column feature cards and no repeated station cards — the nine skills
   share one bench: an editorial index beside a live demonstration panel.
   Selecting a skill lights its segment collar on the sting and runs the
   skill (swap test, shader, fps meter, 375px frame), never describes it twice.
2. No pill CTA, no glow shadows — one sharp-cornered (2px) command bar, the
   install command itself is the call to action.
3. No decorative particles, floating shards, or marquee — the only motion is
   the sting turning and answering the pointer; drag splits its nine segments
   apart; it can be paused, and reduced-motion freezes it composed.

## Type
- Display: **Fraunces** (variable, opsz) light, tight tracking, italic for the
  one stressed word per headline. Self-hosted via `next/font/google` subset.
- Text/UI: **Archivo** regular/medium — a grotesk that stays out of the way.
- Data/labels/commands: **IBM Plex Mono**, tabular numbers, uppercase micro
  labels at 11px with wide tracking (never an eyebrow slogan).
- Scale ratio 1.333; hero clamp(3rem, 7.2vw, 6.5rem), leading 0.98.

## Colour (5 core + 1 accent, glow rationed ≤10%)
- `--ink`        #0A0E14  page ground (near-black blue, never flat: vignette + grain + graph rules)
- `--paper`      #E8ECF2  primary text
- `--steel`      #8B98AB  secondary text / dimension lines
- `--rule`       #1E2836  hairlines
- `--panel`      #0E141E  raised surface (command bar, table rows on hover)
- `--lamp`       #2E7CF6  THE accent — one blue lamp. Used for: the 3D key
  light, the blade tip, the selected segment's collar seam (and every seam at T4), focus rings, hover numerals, and the
  copy-button confirmation. Nothing else glows.

Contrast: paper on ink ≈ 14:1, steel on ink ≈ 6.4:1, lamp on ink ≈ 4.6:1
(large text / UI only, never body copy).

## Shape & material
- One radius language: 2px sharp editorial corners everywhere. No pills.
- Borders are 1px hairlines, never neon.
- Real material: graph-paper rules (CSS gradients), film grain (inline SVG
  turbulence), lathe-turned PBR vertebrae lit by in-scene environment strips,
  over a reflective disc with ruled measurement rings — no external HDR fetch.
  T4 molten is obsidian: near-black iridescent body, heat only in the collar
  seams and blade, glow far under the 10% ration.
- Whitespace is the premium material: sections breathe at 128px desktop /
  72px mobile; the index rows are tall, not cramped.

## Motion score
| Moment | Motion | Duration / easing |
|---|---|---|
| Sting idle | slow turn, 0.12 rad/s, pointer parallax ±0.18 rad | continuous, lerped |
| Hero copy in | rise 12px + fade, staggered 60ms | 700ms cubic-bezier(.22,1,.36,1) |
| Index row hover | numeral turns lamp-blue only; selection ground never doubles | 160ms ease-out |
| Tier switch | highlight flips instantly; material follows 60ms later (timeout, never rAF: a heavy frame must not starve the switch) | 0ms / 60ms |
| Copy command | label swaps to "Copied" only after the clipboard accepts it, "Copy failed" otherwise | 200ms |
| Pause / reduced-motion | sting freezes at a composed angle, copy static | immediate |
One gate for all of it: `motionAllowed({ reduced, paused, hidden, inView })`
in `lib/motion.ts`. Pause button in the top bar; preference in localStorage.
When motion is off, final values are written — nothing is left mid-animation.

## WebGL tiers & gates (the honest part)
- `?gl=0` kill-switch → 2D blueprint fallback (SVG dimension drawing of the
  same sting). `?gl=1` forces WebGL for QA/screenshots.
- GPU gate: software renderers (SwiftShader, llvmpipe, Mesa offscreen) never
  load the 3D chunk; they get the 2D drawing instead.
- No WebGL at all → same 2D drawing, copy unchanged. The page never depends
  on the canvas to make sense.
- DPR capped at 1.75; frameloop stops when the hero is off-screen or the tab
  is hidden; the three.js chunk is dynamically imported, never in first paint.
- Mobile 375px is composed, not stacked: sting moves above the headline, the
  command wraps to two readable lines, the index becomes a 3×3 selector above
  the demo panel, touch targets ≥44px, the header gains a blurred ink
  material once content scrolls under it, and the command bar steps
  aside while scrolling down, returning on scroll up and at the end.

## Content honesty
Every number on the page is real and checkable: 9 skills (the index below),
tiers 0–4, the 375px gate, the ≥7.2 audit gate with no axis under 6.8.
No testimonials, no star counts, no invented metrics. Licence note is exact:
this starter is MIT; GSAP (used by skill 03) is under GreenSock's Standard
License, not MIT — the page says so.
