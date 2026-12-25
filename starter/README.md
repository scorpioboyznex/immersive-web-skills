# starter — the living proof

The showcase site for [immersive-web-skills](../README.md), built with the
skills it ships. If the page looks like a template, the repo has failed its
own audit — that is the point of keeping the proof in the same repo.
Live: https://immersive-web-skills.vercel.app

Concept: **THE NINE-THREAD LOOM**. A monumental black-steel loom in a dark
room weaves a website as bone cloth toward the viewer — nine threads, nine
punched pattern cards, one blue thread. A pattern card is the first
program: a pattern any machine can run, like a skill any AI can run. Every
scroll is one shuttle pass that weaves one skill into the cloth; the
finale cuts the cloth free and its stitched label is the install command.
The mark — nine pattern-card holes, one blue thread through the middle —
is the same in the favicon, header, giant card in the scene, finale label,
README banner, and OG image. Full art direction in [`DESIGN.md`](DESIGN.md).
Kill-switch: `?gl=0` renders a designed loom elevation instead of WebGL;
`?gl=1` forces WebGL for QA.

![Desktop 1440](docs/desktop-1440-hero.png)
![Mobile 375](docs/mobile-375-hero.png)

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run screenshot # real-render proof shots into docs/ (needs the server running)
```

## What to steal from this starter

- **Art direction before code** — [`DESIGN.md`](DESIGN.md) holds the
  one-sentence concept, the bold decision, type/colour/material/motion
  systems. Read it before touching a component.
- **One fixed canvas, scroll travel** (`components/Loom.tsx`,
  `lib/journey.ts`) — the camera rides a keyframed route around the loom;
  HTML text sits in the room, never in panels; stopping scroll stops the
  scene. The cloth is a procedural weave shader (plain/twill/satin, nine
  bands); warp threads, reed teeth, bolts, and card holes are instanced.
- **Zero asset files** — no model, HDRI, or texture files at all. Glow is
  emissive + one additive sprite; there is no post-processing chain, on
  desktop or mobile. Dependencies are only Next, React, three, and
  @react-three/fiber.
- **Tiered WebGL** (`lib/motion.ts`) — `?gl=0` kill-switch, `?gl=1` QA
  force, software-renderer GPU gate before the three.js chunk loads, and
  a designed 2D loom elevation (`components/Fallback2D.tsx`) that is also
  the LCP poster.
- **One motion gate** — `motionAllowed({ reduced, paused, hidden, inView })`
  drives idle/glide/shader; pause persists in localStorage; reduced-motion
  snaps to stations with final values written.
- **Stations that run the skill** — weave-pattern switch, loom explode,
  real pause, shader band, tier switcher with measured FPS/DPR (software
  renderers claim no fps), a true 375px frame, rubric tension threads,
  live design tokens, ship checklist as pattern-card holes.
- **375px composed, not stacked** — portrait loom, headline above the
  frame, station text as a full-bleed bone cloth label, pattern-card rail
  in the thumb zone, targets ≥44px, DPR cap 1.5.

## Stack

Next.js (App Router) · React · three.js · React Three Fiber ·
Bricolage Grotesque + Fraunces italic + Archivo + IBM Plex Mono (OFL, self-hosted via
`next/font`). Deploy config: `vercel.json` (framework only; the Vercel
project root directory is `starter/`).

Licences: this starter is MIT. three.js and R3F are MIT. Fonts are SIL
OFL. GSAP — referenced by skill 03, not used in this starter — is under
GreenSock's Standard License, **not** MIT.
