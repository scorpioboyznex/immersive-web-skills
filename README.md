<div align="center">

![immersive-web-skills — nine pattern-card holes, one blue thread, a loom weaving a website in space](docs/hero-banner.png)

# immersive-web-skills

**Weave a website in space. Nine skills. Any AI. One pattern card.**

Nine lean skills, copy-paste prompts, per-AI templates, and a production Next.js + React Three Fiber starter — so Claude, Codex, Antigravity, Cursor, Copilot, or Gemini builds immersive 3D that looks art-directed, not AI-generated.

[![CI](https://github.com/scorpioboyznex/immersive-web-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/scorpioboyznex/immersive-web-skills/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Skills](https://img.shields.io/badge/skills-9-38bdf8.svg)](skills/README.md)

</div>

## Install (one command)

```bash
npx skills add scorpioboyznex/immersive-web-skills
```

Then tell your AI: *"Use immersive-web-skills. Art-direct first, build second, audit the real render before calling it premium."*

No skills CLI? Copy a template for your tool from [`templates/`](templates/README.md) — `AGENTS.md` (Codex), `CLAUDE.md`, Cursor rules, Copilot instructions, Antigravity rules, or `GEMINI.md` — and point it at [`skills/`](skills/README.md).

## Why nine skills, not nine hundred

Catalogs of hundreds of skills make AI pick the wrong one. This is a lean system with one job: **award-grade 3D that ships and survives a 375px phone.** Every skill carries hard rules, anti-patterns, and a verification gate — not vibes.

| # | Skill | What it forces |
|---|-------|----------------|
| 01 | [art-direction](skills/01-art-direction/SKILL.md) | 3 live references, one-sentence concept that fails the swap test, one bold decision, 12 anti-slop hard bans |
| 02 | [3d-scene-r3f](skills/02-3d-scene-r3f/SKILL.md) | Tiered stack, GPU gate, `?gl=0` kill-switch, instancing, designed 2D fallback |
| 03 | [motion-gsap](skills/03-motion-gsap/SKILL.md) | Motion score, one `motionAllowed` gate + pause control, reduced-motion as design |
| 04 | [shader-ogl](skills/04-shader-ogl/SKILL.md) | Original GLSL, DPR caps, pause discipline, license honesty |
| 05 | [performance-budget](skills/05-performance-budget/SKILL.md) | LCP < 2.0s, CLS < 0.05, INP < 100ms, page-weight caps |
| 06 | [mobile-375](skills/06-mobile-375/SKILL.md) | Mobile composed, not stacked; WebGL survival on real phones |
| 07 | [taste-audit](skills/07-taste-audit/SKILL.md) | Real-render screenshots, second eyes, rubric 40/30/20/10, gate ≥ 7.2 |
| 08 | [design-md-generator](skills/08-design-md-generator/SKILL.md) | Typography, rationed palette, material, motion score — written before components |
| 09 | [ship-vercel](skills/09-ship-vercel/SKILL.md) | Deploy → audit the live render → fix → redeploy, verified logged-out |

## The starter is the proof

[`starter/`](starter/) is a working Next.js + R3F site built with these skills — and it is the proof, not a screenshot of one: a monumental loom in a dark room weaving a website as bone cloth, nine pattern cards, one blue thread. Every scroll runs one shuttle pass that weaves one skill into the cloth; the finale cuts it free and the cloth label is the install command. One procedural canvas (no model, HDRI, or texture files), live FPS/DPR readout, GPU gate before the three.js chunk loads, `?gl=0` loom-elevation fallback, pause-able motion, composed 375px portrait layout. Live: https://immersive-web-skills.vercel.app

```bash
cd starter && npm install && npm run dev
```

| Desktop 1440 | Mobile 375 |
|---|---|
| ![Showcase desktop](docs/showcase-desktop.png) | ![Showcase mobile](docs/showcase-mobile.png) |

## Prompts, stage by stage

[`prompts/`](prompts/README.md) — copy-paste prompts for brief → concept → scene → motion → audit → ship, each with its own verification gate. Works in any AI chat, no install needed.

## The non-negotiables

1. **Art direction before code.** No concept sentence, no build.
2. **The real render is judged.** Screenshots at 1440 + 375px, read by second eyes. Checklists are not proof.
3. **Glow is rationed.** Identity accents ≤ 10% of the surface. Premium is restraint.
4. **No slop signatures.** No emoji icons, no pill-everything, no white-then-cyan headline, no "NO X · NO Y" eyebrow, no three-column feature filler.
5. **3D must survive a phone.** GPU gate, kill-switch, designed fallback, performance budget.
6. **Honest licenses.** This repo is MIT. GSAP is **not** MIT (Standard License — free, with conditions); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Validate

```bash
node scripts/validate-skills.mjs --strict
```

CI runs the validator plus the starter build on every push.

## License

MIT © 2026 Scorpio Boyz Nex. Built clean-room; inspiration attributed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). "Awwwards" is used descriptively for the quality bar — this project is not affiliated with Awwwards.
