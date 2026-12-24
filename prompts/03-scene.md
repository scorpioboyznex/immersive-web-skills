# Stage 3 — 3D scene

Goal: the hero scene, built at the lowest tier that delivers the concept,
with a working escape hatch for weak devices. Pairs with the
`02-3d-scene-r3f`, `04-shader-ogl`, and `05-performance-budget` skills.

## Copy-paste

```text
Build the hero scene from DESIGN.md. Stack: Next.js (App Router) +
React Three Fiber + drei, TypeScript strict, no `any`.

[PASTE DESIGN.md OR POINT TO THE FILE]

Tier rules — pick the lowest tier that delivers the concept, and justify
the pick in one line:
- Tier 0: no WebGL. CSS/SVG/canvas 2D only.
- Tier 1: fragment shader background (OGL or raw WebGL), no scene graph.
- Tier 2: R3F scene living inside the UI (product/object in the page).
- Tier 3: full-canvas experience (game-like, scroll-driven world).
- Tier 4: WebGPU — experiment only, never the default path.

Non-negotiable engineering:
1. GPU gate: detect software rendering / very weak GPU BEFORE loading the
   three.js chunk. Weak device = fallback from DESIGN.md, not a slideshow.
2. Kill-switch: `?gl=0` disables WebGL entirely and the page still reads
   as designed, not broken.
3. Lazy-load the 3D chunk; the hero text and CTA render first (LCP is
   text or a real image, never a canvas that fades in late).
4. Cap devicePixelRatio (max 2 desktop, 1.5 mobile), pause rendering when
   the tab is hidden or the canvas is off-screen.
5. Respect prefers-reduced-motion: render the settled final frame.
6. Assets: only models/textures/fonts with a written licence I can check.
   List every asset with source + licence. No licence = do not use it.
7. Mobile 375px is a designed layout: scene composition, text size, and
   touch targets chosen for 375px, not the desktop layout stacked.

Deliver: the scene component(s), the fallback, and a short report —
tier chosen, chunk size added, what a low-end phone actually sees.
Then stop and show me screenshots at 1440px and 375px before continuing.
```

## Gate

Scene runs, `?gl=0` shows a designed fallback, and the 375px screenshot
looks intentional. Then [04-motion.md](04-motion.md).
