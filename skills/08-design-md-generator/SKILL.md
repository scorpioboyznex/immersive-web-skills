---
name: 08-design-md-generator
description: Generate a complete DESIGN.md design system for a project — typography scale, palette with rationed accent, spacing, radius language, material, motion score, and forbidden list — from the art-direction concept. Use when 01-art-direction is done and before the first component.
---

# 08 — DESIGN.md Generator

`DESIGN.md` is the contract between art direction and code. Without it, every component re-decides type, color, and radius — and the page dissolves into defaults. With it, an AI (or a human) can build ten sections that look like one hand made them.

## When to use

- After `01-art-direction` locks the concept and bold decision, before writing components.
- When onboarding an AI agent to an existing site: reverse-engineer the system into `DESIGN.md` first.

## Inputs (required)

- One-sentence concept + material + bold decision + 3 omissions (from `01-art-direction`).
- Reference lessons (`REFERENCES.md`): what standard to hit, clean-room.
- Brand constraints if any (existing identity, logo, mandatory colors) — discipline *inside* the identity, not replacing it.
- Font licenses: only fonts you may legally self-host/embed; record license per font.

## Workflow

1. **Typography.** One display font with character + one text font (a contrasting voice — serif or mono — beats a second grotesk). Inter/system-ui banned as display; allowed as body. Modular scale ratio 1.25–1.333; define sizes with `clamp()` for display, tracking/leading per size (display: negative tracking, tight leading; labels: small, letterspaced sparingly). Tabular numerals for scores/timers. Self-host, subset, `font-display: swap`.
2. **Color.** ≤5 core values + 1 accent. Write each token's role (bg, surface, text, muted, line, accent) and where the accent may appear — rationed, ≤10% of surface, at interaction/focus points. Text contrast ≥4.5:1 (check pairs, list them). Semantic colors (success/error) are not decoration. Dark backgrounds are not flat black: define the light source, vignette, grain.
3. **Spacing & grid.** 4/8px scale; section rhythm (generous vertical padding is a premium signal); 12-column editorial grid with deliberate asymmetry; container widths; mobile padding and order rules (`06-mobile-375`).
4. **Shape language.** One radius decision (sharp 4px editorial OR soft 20px playful — pick, never mix pill+rounded+sharp). Border style: hairline 1px beats glow shadow. Shadow system: few, soft, neutral; colored glow only where the concept demands and the ration allows.
5. **Material & texture.** At least one real surface: fine grain, paper, blueprint grid, real photo/video. Flat gradient alone = unfinished. Define image treatment (crop, duotone, grain overlay) so media looks art-directed, not stock-dumped.
6. **Motion score.** Table of moments (enter/hover/press/state/success/exit) × duration × easing × purpose; the `motionAllowed({reduced, paused, hidden})` gate and pause control (`03-motion-gsap`). Motion explains state; decorative motion is listed as forbidden.
7. **Iconography.** One vector icon set, one stroke weight. Emoji banned as UI icons.
8. **Forbidden list.** Copy the hard-bans from `01-art-direction` that this project is most at risk of, plus project-specific bans from the concept ("no glassmorphism", "no purple"). A written ban is enforceable in audit; a vibe is not.
9. **Tokens, not prose only.** End `DESIGN.md` with copy-paste tokens (CSS custom properties or Tailwind theme values) so code consumes the system directly. Prose explains *why*; tokens enforce *what*.

## Output template

```md
# DESIGN.md — <project>
## Concept (one sentence) / Bold decision / Deliberate omissions
## Typography (families+licenses, scale table, tracking/leading)
## Color (tokens, roles, accent ration, contrast pairs)
## Spacing & grid
## Shape (radius language, borders, shadows)
## Material & media treatment
## Motion score (table) + motion gate
## Icons
## Forbidden
## Tokens (CSS variables)
```

## Hard rules

- No component code before `DESIGN.md` exists and is approved.
- Every value is a decision with a reason traceable to the concept; "default Tailwind blue" is not a reason.
- Palette ≤5+1, one radius language, ≤2 font families. Exceeding needs written justification.
- Contrast pairs computed, not eyeballed.
- Font/asset licenses recorded in the file or third-party notices.

## Checklist

- [ ] Concept, bold decision, omissions at the top
- [ ] Type scale table with clamp/tracking/leading; licenses noted
- [ ] Color tokens with roles, accent ration, contrast ≥4.5:1 pairs
- [ ] Spacing/grid, radius language, material defined
- [ ] Motion score table + gate
- [ ] Forbidden list project-specific
- [ ] Copy-paste tokens at the end

## Anti-patterns

- DESIGN.md as a mood paragraph with no tokens — unenforceable.
- Twelve colors, three radii, four fonts "for flexibility".
- Copying a reference site's exact palette/type pairing (clean-room: take the standard, not the system).
- Writing DESIGN.md after the build to describe whatever happened.

## Verification

- A fresh agent/human given only `DESIGN.md` + concept builds a section that matches the rest — test it.
- Grep code for hard-coded hex/radius/font values outside tokens: near zero.
- `07-taste-audit` can cite DESIGN.md lines for every deviation it flags.
