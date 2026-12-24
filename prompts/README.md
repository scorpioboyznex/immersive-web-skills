# Prompts — copy, paste, ship

Six stage prompts for building an Awwwards-grade 3D website with any AI
coding agent (Claude Code, Codex, Cursor, Copilot, Antigravity, Gemini CLI).
They work best with the skills in [`../skills/`](../skills/) installed, but
each prompt is self-contained: paste it into a fresh chat and it still works.

## How to use

Run the stages **in order**. Do not skip a gate because the previous stage
"looks fine" — every stage ends with a check you verify before moving on.

| Stage | File | You give it | You get back | Gate before next stage |
|---|---|---|---|---|
| 1 | [01-brief.md](01-brief.md) | Your idea, audience, constraints | A tight brief with one measurable goal | You can state the goal in one sentence |
| 2 | [02-concept.md](02-concept.md) | The brief + 3 reference sites | Visual concept + `DESIGN.md` | Concept passes the swap test |
| 3 | [03-scene.md](03-scene.md) | `DESIGN.md` | The 3D scene / hero, tiered for weak GPUs | Scene runs, `?gl=0` fallback works |
| 4 | [04-motion.md](04-motion.md) | Scene + page structure | Motion system with a written score | Reduced-motion + pause control work |
| 5 | [05-audit.md](05-audit.md) | Screenshots at 1440px and 375px | Scored audit + fix list | Score gate passed, no axis below floor |
| 6 | [06-ship.md](06-ship.md) | Passing build | Deployed site + post-deploy audit | Live URL re-audited clean |

## Rules baked into every prompt

- **Art direction before code.** No component gets written until the concept
  and `DESIGN.md` exist.
- **The product is the hero.** If it is a tool, the canvas/app is the hero —
  never a landing page describing boxes.
- **Real render is the judge.** Screenshots at desktop width and 375px,
  read with actual eyes. Checklists and self-scores are not evidence.
- **Performance budget is a feature:** LCP < 2.0s, CLS < 0.05, INP < 100ms,
  landing payload ≤ 2.5MB.
- **A phone must survive it.** GPU gate before loading three.js,
  `?gl=0` kill-switch, designed 375px layout — not a stacked desktop.
- **No slop:** no emoji as UI icons, no pill-shaped everything, no neon glow
  on every card, no white headline with a cyan second line, no filler
  3-column feature grid, no generated poster pretending to be a preview.
- **Honest content:** no invented metrics, testimonials, or prices. A goal is
  labelled GOAL until real data exists.

## Placeholders

Anything in `[SQUARE BRACKETS]` is yours to fill in. Delete optional lines
you do not need rather than leaving them blank — a blank placeholder tells
the model to guess.
