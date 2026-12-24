# Skills — Immersive Web Skills

Nine lean skills for building award-grade immersive websites with any AI agent — that survive a phone. Not a catalog of hundreds: a small system, in the order you actually work. Each `SKILL.md` follows the [agentskills.io](https://agentskills.io) format (`name` + `description` frontmatter) and is self-contained: when to use, workflow, hard rules, checklist, anti-patterns, verification.

## The order of work

| # | Skill | Job | Gate it enforces |
|---|---|---|---|
| 01 | [art-direction](01-art-direction/SKILL.md) | Concept before code | Swap test + one bold decision; hard-ban slop list |
| 02 | [3d-scene-r3f](02-3d-scene-r3f/SKILL.md) | Production R3F/drei scenes | GPU gate + `?gl=0` kill-switch + designed fallback |
| 03 | [motion-gsap](03-motion-gsap/SKILL.md) | GSAP/ScrollTrigger choreography | Written motion score; one motion gate; reduced-motion |
| 04 | [shader-ogl](04-shader-ogl/SKILL.md) | Lightweight OGL shader atmosphere | DPR caps, pause discipline, original GLSL |
| 05 | [performance-budget](05-performance-budget/SKILL.md) | Speed as a budget | LCP <2.0s, CLS <0.05, INP <100ms, page-weight caps |
| 06 | [mobile-375](06-mobile-375/SKILL.md) | 375px as a design | Thumb zone, ≥44px targets, WebGL survival |
| 07 | [taste-audit](07-taste-audit/SKILL.md) | Judge the real render | Rubric 40/30/20/10, gate ≥7.2, no axis <6.8, second eyes |
| 08 | [design-md-generator](08-design-md-generator/SKILL.md) | DESIGN.md system contract | Type/palette/material/motion tokens before components |
| 09 | [ship-vercel](09-ship-vercel/SKILL.md) | GitHub + Vercel, verified live | Live render audit loop before "final" |

## How to run a build with them

1. **01 → 08 first, always.** References, one-sentence concept, bold decision, then `DESIGN.md`. No code before this exists.
2. **Pick the lowest effect tier that serves the concept:** no-3D (CSS/motion, 03) → shader background (04) → R3F scene (02). Many award winners use no WebGL at all.
3. **05 + 06 run in parallel with building**, not after: budgets and the 375px layout are constraints from day one.
4. **07 after every iteration** — screenshots of the real page, auditor ≠ builder, minimum two fix rounds.
5. **09 to ship**, then audit the live URL and loop fix → redeploy until clean.

## Principles baked into every skill

- **Real render is what's judged.** Blueprints, checklists, and self-scores are not evidence.
- **Restraint is premium.** Glow rationed, palette ≤5+1, one radius language, effects budgeted.
- **Fallbacks are designed states.** `?gl=0`, reduced-motion, and no-JS pages look intentional.
- **Honest licenses.** three.js/R3F/drei/OGL/Motion are MIT; **GSAP is not MIT** (GreenSock Standard License). Shader/font/model licenses are recorded, never assumed. Everything here is written clean-room.
- **No invented proof.** No fake metrics, testimonials, or "premium" claims without the render to back them.
