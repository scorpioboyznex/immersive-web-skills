# Immersive web — Copilot instructions

Awwwards-grade 3D websites that survive a phone. Depth lives in the skills
in `skills/` (or `.agents/skills/`): `01-art-direction`, `02-3d-scene-r3f`,
`03-motion-gsap`, `04-shader-ogl`, `05-performance-budget`, `06-mobile-375`,
`07-taste-audit`, `08-design-md-generator`, `09-ship-vercel`. Read the
matching `SKILL.md` before working in its area; stage prompts are in
`prompts/`.

## Non-negotiables

1. **Art direction before code.** Brief → concept (must fail the swap test)
   → `DESIGN.md` → code. Name the one bold decision a template would not
   take; no answer = not ready to build.
2. **The product is the hero.** Tool = canvas/app first, never a landing
   page describing boxes.
3. **Budget:** LCP < 2.0s, CLS < 0.05, INP < 100ms, landing ≤ 2.5MB.
   Designed 375px layout, not stacked desktop.
4. **WebGL escape hatches:** GPU gate before loading the three.js chunk
   (no 3D on software rendering), `?gl=0` kill-switch with a designed
   fallback, DPR caps, pause off-screen/hidden.
5. **Motion system:** one gate `motionAllowed({reduced, paused, hidden})`,
   visible Pause/Resume control persisted in localStorage, settled final
   values when motion is off, `prefers-reduced-motion` respected.
6. **No slop:** no emoji UI icons, pills everywhere, neon glow on every
   card, white headline + cyan second line, "NO X · NO Y" eyebrows, filler
   3-column features, generated posters as previews, decorative motion,
   Inter/system as display type. Glow identity rationed to ≤10% of surfaces.
7. **Honest content:** no invented metrics/testimonials/prices; goals
   labelled GOAL. Assets only with a written licence (GSAP is Standard
   License, not MIT — see `THIRD_PARTY_NOTICES.md`).
8. **Judge the real render:** screenshot 1440px + 375px, audit with the
   rubric in `07-taste-audit` (gate ≥7.2, no axis <6.8), fix, re-shoot —
   minimum two rounds. Self-scores are not evidence.
9. **Ship verified:** deploy → open live URL in a real browser → re-audit
   → fix → redeploy until clean. Never claim live unverified; never buy a
   domain without explicit approval.
