# starter — the living proof

The showcase site for [immersive-web-skills](../README.md), built with the
skills it ships. If the page looks like a template, the repo has failed its
own audit — that is the point of keeping the proof in the same repo.

Concept: a dawn test yard. A complete mechanical scorpion — authored
armour body, piston claws, eight jointed legs, three-storey tail — stands
on wet concrete in blue-grey fog, lit by a self-hosted dawn HDRI with real
CC0 PBR steel/concrete (provenance in `public/assets/LICENSES.md`) and a
tiered cinematic post chain (selective bloom, desktop DOF, ACES once,
vignette, grain). Scrolling drives the camera along the tail's nine
segments — each one a station that runs one skill — until the sting lights
blue and plants the install command in the ground. Full art direction in
[`DESIGN.md`](DESIGN.md). Kill-switches: `?gl=0` 2D blueprint, `?post=0`
ungraded scene for weak GPUs.

![Desktop 1440](docs/desktop-1440-hero.png)
![Mobile 375](docs/mobile-375-hero.png)

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run screenshot # real-render proof shots into docs/ (needs the server running)
```

## What to steal from this starter

- **Art direction before code** — [`DESIGN.md`](DESIGN.md) holds the
  one-sentence concept, the bold decision, type/colour/motion systems.
  Read it before touching a component.
- **One fixed canvas, scroll travel** (`components/Yard.tsx`,
  `lib/journey.ts`) — the camera rides a spline along the object; HTML
  panels carry the text; stopping scroll stops the scene.
- **Tiered WebGL** (`lib/motion.ts`) — `?gl=0` kill-switch, `?gl=1` QA
  force, software-renderer GPU gate, and a designed 2D silhouette fallback
  (`components/Fallback2D.tsx`) that is also the LCP poster.
- **One motion gate** — `motionAllowed({ reduced, paused, hidden, inView })`
  drives idle/glide/shader; pause persists in localStorage; reduced-motion
  snaps to stations with final values written.
- **Stations that run the skill** — ground switch, segment split, real
  pause, shader skin, tier switcher with measured FPS/DPR, a true 375px
  frame, rubric bars, live design tokens, ship checklist.
- **No external HDR** — the PBR environment is built from drei
  `Lightformer`s in-scene, so first paint never waits on a CDN.
- **375px composed, not stacked** — portrait camera reframe, solid paper
  sheet, rail in the thumb zone, targets ≥44px, DPR cap 1.5.

## Stack

Next.js (App Router) · React · three.js · React Three Fiber · drei ·
Archivo + IBM Plex Mono (self-hosted via `next/font`).

Licences: this starter is MIT. three.js, R3F and drei are MIT.
GSAP — referenced by skill 03, not used in this starter — is under
GreenSock's Standard License, **not** MIT.
