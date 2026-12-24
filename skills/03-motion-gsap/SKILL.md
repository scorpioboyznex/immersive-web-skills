---
name: 03-motion-gsap
description: Choreograph scroll and interface motion with GSAP and ScrollTrigger from a written motion score — one motion gate, reduced-motion and pause support, transform/opacity only. Use for scroll storytelling, pinned scenes, and state transitions on immersive sites. Note GSAP is not MIT-licensed.
---

# 03 — Motion with GSAP

Animation is the floor, not the differentiator: award sites all move. What separates premium from slop is motion that explains state and tells a story, choreographed from a score — not effects sprinkled per component.

**License, honestly:** GSAP is **not MIT**. It ships under GreenSock's own Standard License (free for most commercial sites, with restrictions — notably you may not use it to build a competing no-code animation tool). Do not write "MIT" in your repo notices. Read the current terms at gsap.com before redistributing or building tooling on it. (The official gsap-skills repo is MIT; the library is not.)

## When to use

- Scroll-driven storytelling, pinned sections, scrubbed timelines, sequenced reveals.
- Coordinating DOM motion with a 3D scene (`02-3d-scene-r3f`) or shader (`04-shader-ogl`).
- Not for: simple hover/fade (CSS transitions), layout animation in React lists (a layout-animation library), or hiding slow content behind a loader animation.

## Workflow

1. **Write the motion score first** (in `DESIGN.md`): every moment — enter, hover, press, state change, success, exit — with duration, easing, and purpose. One easing family, 2–3 durations (e.g. 150/300/600ms). Motion that cannot state its purpose is deleted.
2. **Install one gate.** All motion checks `motionAllowed({ reduced, paused, hidden })`: `prefers-reduced-motion`, a visible Pause/Resume motion control, and tab visibility. When motion is off, write final values immediately — never leave elements mid-animation or invisible.
3. **Register once, clean up always.** `gsap.registerPlugin(ScrollTrigger)` in one module. In React, use `useGSAP` from `@gsap/react` (or `gsap.context`) scoped to a ref; revert on unmount. Leaked ScrollTriggers after route change are the #1 GSAP bug.
4. **Animate compositor properties only:** `transform` and `opacity` (x/y/scale/rotation/autoAlpha). Never width/height/top/left/margin — layout thrash kills INP and mobile FPS. Use `will-change` sparingly and remove it after.
5. **ScrollTrigger with restraint.** One pinned story per page is usually enough. `scrub` tied to scroll position for scenes; `toggleActions` for reveals. Set `invalidateOnRefresh` for responsive values, call `ScrollTrigger.refresh()` after fonts/images load, and test with the mobile URL bar collapsing (resize events).
6. **Sequence, don't scatter.** Lifecycle per element/section: mount → intro → settled → outro → leave. The outgoing thing finishes leaving before the incoming starts arriving. Stagger groups by 30–80ms; more reads as lag.
7. **Sync with scroll, don't fight it.** No scroll-jacking libraries on content pages; native scroll + ScrollTrigger. Lenis-style smoothing only if the concept demands it, disabled under reduced-motion and on touch if it causes jank.
8. **Reduced-motion is a designed state.** Content fully visible, final values written, pinned/scrubbed scenes become static stacked sections. Test it, screenshot it.

## Hard rules

- No motion without a line in the motion score; no decorative floating/parallax filler.
- One motion gate + pause control on every page with ambient/looping motion.
- Transform/opacity only; no animating layout properties.
- Every ScrollTrigger is created inside a context that reverts on unmount/route change.
- Content is never invisible if JS fails: set initial states from JS (`gsap.set`), not CSS `opacity: 0` in the stylesheet.
- License honesty: GSAP ≠ MIT; record it correctly in third-party notices.

## Checklist

- [ ] Motion score in `DESIGN.md` (moments, durations, easings, purposes)
- [ ] `motionAllowed` gate + Pause/Resume control + hidden-tab pause
- [ ] Plugins registered once; `useGSAP`/context cleanup verified across route changes
- [ ] Transform/opacity only; no layout-property tweens
- [ ] Pinned/scrubbed sections tested at 375px with collapsing URL bar
- [ ] Reduced-motion state designed and screenshotted
- [ ] No-JS / JS-failure state shows all content
- [ ] GSAP license recorded correctly (not MIT)

## Anti-patterns

- Every section fading up 40px with the same ease — the template tell.
- Marquee, floating blobs, and parallax on everything, explaining nothing.
- `scrub: true` on text paragraphs so reading speed is hostage to scroll.
- Timelines created in render/effect without cleanup; double animations after navigation.
- Loader animations masking a 4s LCP instead of fixing performance (`05-performance-budget`).
- Hover-only motion carrying meaning on touch devices.

## Verification

- Toggle reduced-motion in devtools: page complete, static, premium.
- Navigate away and back 3×: no duplicated triggers, no stuck pins.
- Performance panel during scroll: no long tasks from tween callbacks; 60fps on desktop, ≥30fps mid-range phone.
- Screenshot mid-scroll states at 1440 + 375 for `07-taste-audit`.
