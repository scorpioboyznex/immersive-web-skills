---
name: 02-3d-scene-r3f
description: Build production 3D scenes with React Three Fiber and drei in Next.js — Canvas setup, instancing, frugal postprocessing, GPU gate, ?gl=0 kill-switch, and a real non-WebGL fallback. Use when a site needs interactive 3D that must survive a mid-range phone.
---

# 02 — 3D Scene with React Three Fiber

3D is the easiest way to make a site feel premium and the easiest way to make it crash on a phone. This skill is the production discipline: gate the GPU, budget the scene, always ship a fallback. three.js, @react-three/fiber, and @react-three/drei are MIT-licensed.

## When to use

- Interactive product viewer, hero scene, configurator, 3D-in-UI in a React/Next.js site.
- Not for: a decorative background (use `04-shader-ogl`, far cheaper), a full game (vanilla three.js or a game engine), or when a photo/video tells the story better. Roughly a third of award-winning sites use no WebGL at all — concept beats technology.

## Workflow

1. **Decide the tier first.** No-3D (CSS/motion) → shader background (OGL) → R3F scene → vanilla/game → WebGPU experiment. Pick the lowest tier that serves the concept from `01-art-direction`.
2. **Gate before you load.** Never ship the three.js chunk to a device that will render it in software:
   - Kill-switch: `?gl=0` in the URL disables WebGL entirely (debugging, support, screenshots).
   - GPU gate: check `navigator.hardwareConcurrency`, device memory where available, mobile UA + DPR, and a WebGL context probe; detect software renderers (SwiftShader/llvmpipe strings via `WEBGL_debug_renderer_info`) and fall back.
   - Respect `prefers-reduced-motion` and Data Saver: show the static fallback.
3. **Lazy-load the scene.** `next/dynamic` with `ssr: false`, loaded after first paint / on intersection. The LCP element is text or a poster image, never the canvas.
4. **Set up the Canvas frugally.**
   - `dpr={[1, 1.75]}` (cap it; full retina DPR on a phone is a furnace), `frameloop="demand"` for mostly-static scenes, `gl={{ antialias: true, powerPreference: 'high-performance' }}`.
   - One `<Canvas>` per page. Multiple canvases = multiple contexts = mobile death.
   - Pause rendering when the tab is hidden or the canvas is off-screen (`frameloop` toggle / `useInView`).
5. **Build the scene with budgets.** Draw calls <100, triangles sized to the tier, textures ≤2048px (1024 for mobile), KTX2/Basis compression for big textures, Draco/meshopt for geometry. Reuse geometries and materials; dispose on unmount.
6. **Instance repeated things.** Particles, tiles, cards, stars: `<instancedMesh>` with per-instance color/matrix, not hundreds of meshes. Update matrices in `useFrame` only when something actually moves; write final values when motion is off.
7. **Light like a photographer, cheaply.** One key light + environment map (drei `Environment`, low-res preset or a small custom HDRI) beats five shadow-casting lights. Shadows: one caster, tight shadow camera, 1024 map. Bake what does not move.
8. **Postprocessing is a budget line, not a default.** `@react-three/postprocessing`: pick at most 2–3 effects (e.g. Bloom + Vignette), `multisampling={0}` on mobile, half-float only if needed. If the scene needs heavy post to look good, the scene is under-lit — fix lighting first.
9. **Ship the fallback as a designed state.** Poster image / CSS composition with the same layout and copy, same CTA. Test it via `?gl=0`. A fallback that looks broken is a bug, not a fallback.
10. **Handle context loss.** Listen for `webglcontextlost`, show the fallback, offer reload. Never a black rectangle.

## Hard rules

- `?gl=0` kill-switch and GPU gate exist before the first mesh is added.
- Canvas never blocks LCP: poster/text paints first, scene fades in.
- DPR capped, one canvas, pause off-screen/hidden. No exceptions for "just a hero".
- No model/texture without a written license; compress and resize every asset (see `05-performance-budget`).
- Interaction must work with touch and keyboard where it carries meaning; hover-only 3D is decoration — label it as such and keep content reachable without it.
- Scroll-jacking a canvas over the whole page is banned unless the concept demands it and `06-mobile-375` passes.

## Checklist

- [ ] Tier chosen and justified in one line
- [ ] `?gl=0` + GPU/software-renderer gate + reduced-motion fallback all verified
- [ ] Scene lazy-loaded; LCP is not the canvas
- [ ] `dpr` capped, one Canvas, pause when hidden/off-screen
- [ ] Draw calls / triangles / texture sizes within budget; instancing for repeats
- [ ] ≤3 postprocessing effects; mobile multisampling off
- [ ] Fallback designed, same layout/copy/CTA; context-loss handled
- [ ] Licenses recorded for every model/texture/HDRI

## Anti-patterns

- Importing all of drei/three into the main bundle for one spinning logo.
- `dpr={[1, 2]}` + Bloom + 4K textures on a phone hero.
- Hundreds of individual meshes for particles instead of instancing.
- `useFrame` setState every frame (re-render storm) — mutate refs, not state.
- Loading a 40MB GLB "because it looked good in Blender".
- Black canvas on WebGL failure; no poster, no message.

## Verification

- Load with `?gl=0`: page is complete and premium without WebGL.
- Throttle to a mid-range Android profile (4× CPU, Slow 4G): scene interactive, no jank scroll, FPS ≥30 in-scene.
- Check bundle: three.js chunk is lazy and absent from the initial route payload.
- Screenshot desktop 1440 + mobile 375 with the scene live and with fallback (`07-taste-audit`).
