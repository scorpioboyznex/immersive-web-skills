---
name: 04-shader-ogl
description: Build lightweight WebGL shader backgrounds and effects with OGL — fullscreen fragment shaders, uniforms driven by scroll/pointer, DPR caps, pause and fallback discipline. Use when a page needs atmosphere (gradient fields, grain, distortion) without the weight of three.js.
---

# 04 — Shaders with OGL

Most "3D-looking" premium backgrounds are one fragment shader on one triangle. OGL is a minimal WebGL library (MIT) — a few KB instead of three.js's hundreds — ideal for atmosphere: flowing gradient fields, grain, refraction, image distortion. Reach for it before R3F; escalate only when real geometry/interaction demands it (`02-3d-scene-r3f`).

## When to use

- Animated hero background, section atmosphere, image hover distortion, transition wipes.
- The concept needs a *material* (light through fog, ink in water, heat shimmer) more than objects.
- Not for: product viewers, scenes with cameras/models (R3F), or anything a CSS gradient + grain overlay already achieves. If a static image looks 95% as good, ship the image.

## Workflow

1. **Name the material in the concept** (`01-art-direction`). The shader visualizes the one-sentence concept; "pretty aurora" with no material story is slop with extra steps. Write what it is: e.g. "light refracting through deep water above a dark desk".
2. **One fullscreen triangle.** OGL `Renderer`, `Program`, `Mesh` with a `Triangle` geometry. Fragment shader does the work; vertex shader passes UVs. No scene graph, no camera.
3. **Uniforms are the API.** `uTime`, `uResolution`, `uPointer` (lerped, never raw), `uScroll`, palette colors as uniforms from `DESIGN.md` tokens — never hard-coded hex inside GLSL strings scattered through components. One palette source of truth.
4. **Cap the cost.** DPR `Math.min(devicePixelRatio, 1.5)` for backgrounds (1.0–1.25 on mobile is usually invisible under grain). Fragment cost scales with pixels: expensive noise at full retina is how phones melt. Prefer fewer octaves + dithering over brute-force fbm.
5. **Pause aggressively.** Stop the RAF loop when: tab hidden, canvas off-screen (IntersectionObserver), reduced-motion, or user pressed pause (same `motionAllowed` gate as `03-motion-gsap`). Resume cleanly; time uniform must not jump.
6. **Gate and fall back.** Same discipline as R3F: `?gl=0` kill-switch, WebGL support probe, software-renderer detection. Fallback is a designed CSS gradient + grain (or a rendered still of the shader) with identical layout/copy. Context loss → fallback, never black.
7. **Write original GLSL.** Do not copy Shadertoy shaders: default Shadertoy license is CC BY-NC-SA (non-commercial) unless stated otherwise. Study techniques, write your own, record any licensed source in third-party notices.
8. **Compile-check in CI/dev.** Log shader compile errors loudly in development; in production, a failed compile silently swaps to the fallback. Test on a real low-end Android GPU — Mali/Adreno quirks (precision, `texture2D` in loops) do not show on desktop.

## Hard rules

- Palette comes from design tokens via uniforms; shader never invents brand colors.
- DPR capped, loop paused off-screen/hidden/reduced-motion, `?gl=0` works.
- Text over a shader keeps ≥4.5:1 contrast at every point of the animation — check the brightest frame, not the average. Add a scrim if needed.
- No copied shader code without a compatible written license.
- Pointer effects degrade gracefully on touch (scroll/time drive the uniform instead); nothing essential requires hover.
- The shader is atmosphere, not content: removing it must not remove information.

## Checklist

- [ ] Material named in the concept; shader serves it
- [ ] Fullscreen triangle, uniforms from design tokens
- [ ] DPR capped (≤1.5, lower on mobile); octave count justified
- [ ] Pause: hidden / off-screen / reduced-motion / user pause
- [ ] `?gl=0` + WebGL probe + designed CSS/still fallback; context-loss handled
- [ ] Contrast over brightest frame ≥4.5:1
- [ ] GLSL original or license recorded; tested on low-end Android GPU

## Anti-patterns

- Importing three.js for a gradient.
- Full-retina DPR + 8-octave fbm + chromatic aberration on a phone hero.
- Copy-pasting a Shadertoy shader into a commercial site.
- Rainbow aurora behind every section because it was easy.
- RAF loop running forever below the fold, draining battery.
- Pointer-chasing distortion that makes text unreadable.

## Verification

- `?gl=0` and reduced-motion: page still premium, layout identical.
- FPS + GPU time on a mid-range phone profile; scroll stays smooth with shader running.
- Screenshot brightest animation frame at 1440 + 375; check text contrast (`07-taste-audit`).
- Bundle check: OGL chunk is small and lazy; shader strings not duplicated per component.
