# Contributing

Thanks for helping make immersive websites that survive a phone. This repo
is deliberately lean — 7–9 sharp skills beat a catalog of hundreds, because
every extra skill lowers the odds an agent picks the right one. Contributions
that sharpen what exists are worth more than contributions that add bulk.

## Ground rules

1. **Clean-room only.** Write from your own experience and primary docs.
   Never copy code, text, or data from projects without a compatible
   license — if there is no license file, treat it as all-rights-reserved
   and link instead. No GPL code in this MIT repo.
2. **Licenses stated correctly.** three / R3F / drei / Motion are MIT.
   GSAP is **not** MIT (Standard License) — never write otherwise.
   Fonts/models/shaders need a written license, listed where used.
3. **No slop, including in docs.** No emoji as UI icons or decoration, no
   invented metrics/testimonials/prices, no "premium" claims without a
   screenshot to back them.
4. **Evidence over assertion.** Performance or quality claims need measured
   numbers or 1440px + 375px screenshots of the real render.

## Adding or editing a skill

- One folder per skill under `skills/`, named `NN-kebab-case`, containing
  `SKILL.md` with frontmatter:

  ```yaml
  ---
  name: kebab-case-matching-the-folder
  description: What it does. Use when ... (the trigger matters most)
  ---
  ```

  The `name` may omit the numeric folder prefix
  (`skills/01-art-direction/` → `name: art-direction`).
- Keep the body tight: when to use it, the workflow, the hard rules, the
  failure modes. Link to sibling skills instead of repeating them.
- Before opening a PR, run the validator:

  ```bash
  node scripts/validate-skills.mjs
  ```

  CI runs the same check plus the starter build.

## Prompts and templates

- Prompts (`prompts/`) are copy-paste English, one stage per file, each
  ending in a verifiable gate. Placeholders in `[SQUARE BRACKETS]`.
- Templates (`templates/`) stay short: non-negotiables + pointers to
  skills. If you change a rule, change it in every template and the skill.

## Examples

An example earns its place with proof: live URL or runnable code, desktop
(1440px) and 375px screenshots, measured LCP/CLS/INP, and the asset license
list. See [examples/README.md](examples/README.md).

## Pull requests

- One concern per PR; describe what changed and how you verified it
  (validator output, screenshots, build log).
- New skill proposals: open an issue first with the gap it fills and why an
  existing skill cannot cover it. Lean is a feature.
