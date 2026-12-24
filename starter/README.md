# starter — the living proof

The showcase site for [immersive-web-skills](../README.md), built with the
skills it ships. If the page looks like a template, the repo has failed its
own audit — that is the point of keeping the proof in the same repo.

![Desktop 1440](docs/desktop-1440.png)
![Mobile 375](docs/mobile-375.png)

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
- **Tiered WebGL** (`lib/motion.ts`, `components/HeroStage.tsx`) —
  `?gl=0` kill-switch, `?gl=1` QA force, software-renderer GPU gate,
  2D blueprint fallback that still reads as design.
- **One motion gate** — `motionAllowed({ reduced, paused, hidden, inView })`
  drives the R3F frameloop; pause button persists in localStorage;
  reduced-motion gets a composed still frame, never a blank canvas.
- **No external HDR** — the PBR environment is built from drei
  `Lightformer`s in-scene, so first paint never waits on a CDN.
- **Editorial index, not feature cards** — hairline rows, tabular numbers,
  one blue accent rationed to ≤10% of the surface, sharp 2px corners.
- **375px composed, not stacked** — on a phone the 3D object leads,
  then the argument; the index reflows to number/name/description.

## Stack

Next.js (App Router) · React · three.js · React Three Fiber · drei ·
Fraunces + Archivo + IBM Plex Mono (self-hosted via `next/font`).

Licences: this starter is MIT. three.js, R3F and drei are MIT.
GSAP — referenced by skill 03, not used in this starter — is under
GreenSock's Standard License, **not** MIT.
