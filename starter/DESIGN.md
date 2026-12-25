# DESIGN.md — immersive-web-skills starter / showcase (cinematic rebuild, 25 Dec 2026)

## Concept (one sentence, allowed to fail)
A dawn test yard: a complete mechanical scorpion (authored armour body,
piston claws, eight jointed legs) stands on wet concrete in blue-grey fog,
its three-storey tail arcing overhead; scrolling drives the camera along
the tail's nine segments — each one opening to run one skill — until the
sting lights blue and plants the install command in the ground. Cinematic
layer: CC0 PBR (ARM + nor_gl, binary metalness), dawn HDRI lighting-only
(Lightformer on mobile), selective bloom / desktop DOF / ACES-once /
vignette / grain, ground fog + dust, film light ratio key:fill:rim.

Swap test: this sentence cannot describe a SaaS dashboard, a portfolio, or a
crypto landing page without changing. It only makes sense for Scorpio Boyz
Nex (the tail), nine skills (nine segments), and the product promise (3D
tested until it survives a phone = a test yard). Material = matte powder-coat
steel + wet concrete. Light = foggy dawn + one blue source at the sting tip.
Forbidden = black void, serif display, feature cards, pills, decorative
particles, a box around the object, a floating command bar.

References (clean-room, lessons only): premotio (text paints first, chapters
with declared length, bright ground), Autopilot (one typeface, hierarchy by
size), Loopsii (numbered chapters, bright confidence), Monet 100 (scroll =
camera on a spline), Oryzo AI (one object, one continuous world, UI quiet),
Igloo Inc (one material system, colour as event), Bruno Simon (a world you
travel, not a hero you look at).

## The bold decision
Cyberpunk in foggy daylight. The black void is deleted; the blue-glow
identity survives as rare event-light in a bright world (≤10% of surface:
sting tip, active segment seam, wet-ground streak, focus ring, copy
confirmation), and darkness returns only as the finale payoff. The headline
is small and sits on the ground; the tail is giant and cropped by the frame.
There is no bench and no feature section: the nine skills exist only as
stations on the body of the tail, run in place. Install is the climax, not a
floating bar — yet reachable in five seconds from hero and header.

Three things deliberately NOT done (that a template would do):
1. No bench/index/demo panel, no 3-column cards — scroll travel is the only
   navigation through the nine skills, with a numbered rail to jump.
2. No floating command bar, no pill buttons, no white chrome boxes — the
   header and rail dissolve into the scene (dawn scrim, slim ticks) and turn
   ink-dark with the finale; install lives in the hero flow and the finale;
   one radius language (2px) everywhere.
3. No serif display, no decorative mono — Archivo squeezed to condensed
   yard signage for display, quiet grotesk body; IBM Plex Mono only for real
   data (install command, station numbers, live FPS/DPR readout).

## Type
- One family: **Archivo** (variable, width axis). Display is condensed
  (font-stretch 72%), uppercase, weight ~640 — yard signage; body is the
  regular grotesk. Self-hosted via `next/font/google` subset.
- Data only: **IBM Plex Mono** — install command, station numbers, readouts.
- Hero clamp(2.5rem, 5.2vw, 4.75rem) weight 500, tracking −0.02em, leading
  1.02. Station name ~34px, station number 64px weight 600. Body 17px/1.6,
  measure ≤58ch. Data labels 12px.

## Colour (5 core + 1 accent, glow rationed ≤10%)
- `--fog`      #D9E1EC  dawn sky/fog, main ground
- `--paper`    #EFF3F8  solid text surfaces, header, station panels
- `--ink`      #0B1220  primary text, finale ground, primary buttons
- `--steel`    #46566E  secondary text, ground lines, data labels
- `--concrete` #93A3B8  wet ground, shadows, neutral material
- `--lamp`     #1E6BFF  THE accent — sting tip, active seam, ground streak,
  focus ring, copy confirmation. Never body text.

Contrast: ink on paper/fog ≈ 13:1; steel on paper ≈ 6.9:1; paper on ink
≈ 13:1. Finale inverts to ink ground with paper text; blue glow peaks there
and still stays under the 10% ration for the whole page.

## Shape & material
- One radius language: 2px sharp corners everywhere. No pills.
- Borders are 1px hairlines in steel at low alpha, never neon.
- Real material: authored armour segments — angular shield cross-section
  swept through bevel stations, raised dorsal deck plate, swept blade,
  lateral armour plates, hex bolts, vent slits, bellows joints closing every
  gap — in satin machined steel (brushed/cast procedural skin, dawn
  environment) over slab-jointed concrete with painted ring, centreline
  dashes, station numerals and hazard chevrons; hangar silhouettes, light
  poles, fence and a low sun make the horizon. No stars, no particles, no
  chrome mirror, no capsules.
- Silhouette gate: the tail must read as a scorpion tail at 64px solid black
  before any material is judged — giant cropped arc, exponential taper,
  oversized telson blade pointing at the ground.
- Tier materials apply to the whole tail: T0 blueprint wireframe on fog,
  T1 flat matte, T2 powder-coat (default), T3 frosted glass, T4 obsidian
  with blue seams (the finale material).

## Structure (one fixed canvas, HTML text)
Hero (100vh, tail cropped top-right, install in flow) → nine stations
(~92vh each, camera travels the tail spline, solid paper panel alternating
sides, rail 01–09 to jump; grouped Direct 01–03 / Build 04–06 / Prove
07–09) → dark finale (sting plants, install large) → designed footer.
Each station runs its skill in place: ground switch (01), segment split
(02), real pause (03), shader on the active segment (04), tier switcher +
live FPS/DPR (05), 375px frame over the scene (06), rubric bars (07),
palette swatches + type specimen (08), ship checklist (09).

## Motion score
| Moment | Motion | Duration / easing |
|---|---|---|
| Scroll travel | camera glides the tail spline, damped; stop scrolling = scene stops | scroll-scrubbed, damp λ≈3.2 |
| Hero copy in | rise 16px + fade, staggered | 700ms cubic-bezier(.22,1,.36,1) |
| Segment split (drag / station 02) | segments separate along the spine, spring back | damp λ≈7 |
| Active seam | lamp light moves to the station's segment | 240ms ease-out |
| Finale | fog ground darkens to ink, sting tip lights, streak lengthens | scroll-scrubbed |
| Pause / reduced-motion | idle and glide off; camera snaps to station, final values written | immediate |

One gate for all of it: `motionAllowed({ reduced, paused, hidden, inView })`
in `lib/motion.ts`. Pause button in the solid header; preference in
localStorage. Drag is horizontal only (`touch-action: pan-y`); vertical
scroll belongs to the browser.

## WebGL tiers & gates (the honest part)
- `?gl=0` kill-switch → designed 2D fallback: the same journey as a technical
  silhouette drawing on fog, every panel and the install intact.
- GPU gate: software renderers (SwiftShader, llvmpipe, Mesa offscreen) never
  load the three.js chunk. `?gl=1` forces WebGL for QA/screenshots.
- DPR capped 1.75 desktop / 1.5 mobile; no bloom/AO/DOF; one shadow light;
  canvas sleeps when the tab is hidden; three.js dynamically imported after
  first paint — headline and silhouette poster are the LCP, never the canvas.
- Mobile 375px is composed, not stacked: camera reframes portrait, text on a
  solid paper sheet at the bottom, one action per screen, targets ≥44px,
  rail in the thumb zone, install in hero + header + finale. No floating bar.

## Content honesty
Every number on the page is real and checkable: 9 skills, tiers 0–4, the
375px gate, DPR caps, the ≥7.2 audit gate with no axis under 6.8 (a gate,
not a claimed score — the builder never scores their own work). Live FPS/DPR
readout is measured, not printed. No testimonials, no invented metrics.
Licence note is exact: this starter is MIT; GSAP (used by skill 03) is under
GreenSock's Standard License, not MIT — the page says so.

## Round 3 (25 Dec 2026, after independent audit 7.26)
- Segment sculpted, not assembled: curved superellipse shield section,
  smooth-shaded indexed sweep; three overlapping armour shingles per
  segment (raised rear lip, machined chamfer, tucked front edge) over a
  dark core; overlapping deck/cheek plates; hex bolts seated on washer
  discs sunk into the plate; emissive seam recessed in the joint groove
  (no tape tab); bellows joints close every gap.
- Telson is a curved blade tapering to a point (elliptical section,
  flattened), emissive needle at the tip. Finale light spreads: radial
  pool + gradient streak, alpha to zero on every edge — no decal
  rectangle; ground env reflection and paint dim with the night so no
  bright leak fights the finale.
- Yard is a place: hangars with cladding seams, window strips (some
  lit), parapets, roof plant, ribbed doors; chain-link fence; lamps
  with bases/arms/heads kept out of the text zone; jersey barriers,
  barrels, cones; wet patches holding the sky; sky shader dithered
  against banding.
- Station composition is subject-first: smaller sign panels (solid
  number block, no ghost numeral, no mono eyebrow), camera frames the
  active segment whole in the free half, right panels clear the rail,
  rail carries its own scrim. Controls are yard instruments: light
  swatches, material chips per tier, numbered ship steps.
- Contour shader runs on arrival at station 04 — the frame proves the
  claim. Budget numbers labelled as targets measured on the live deploy.
- Mobile: hero yaws the arc so base–busur–sting share one portrait
  frame; station sheet capped at 52svh with the segment riding in the
  top half; ?gl=0 annotations sized to read at 375px.
