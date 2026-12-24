---
name: 01-art-direction
description: Art-direct an immersive website before any code — live references, a one-sentence visual concept that fails the swap test, a bold decision, and anti-slop hard bans. Use when at the start of every premium/3D site build, redesign, or when a page "looks AI-generated".
---

# 01 — Art Direction (Anti-Slop)

Process compliance is not taste. Checklists measure obedience, not quality. This skill forces real design decisions *before* code, because the statistical default of a language model (dark blue, glow, pills, rounded cards) is not a decision — it is what every other AI site looks like.

## When to use

- Starting any immersive, 3D, or premium marketing/product site.
- A page looks generic, templated, or "AI slop" and needs a redesign direction.
- Before `02-3d-scene-r3f`, `03-motion-gsap`, or `04-shader-ogl`: effects amplify a concept; they cannot replace one.

## Workflow

1. **Study 3 live references.** Pick currently-live premium sites in the same class (award galleries, best-in-class product sites). Screenshot each. For each, write 3 lessons: type decision, grid, color/light, motion — and *why it feels expensive*. Save as `REFERENCES.md` with URL + access date. Take the courage and the standard, never the layout or assets (clean-room).
2. **Write the one-sentence concept.** It must be falsifiable and material, not adjectives. Weak: "modern, clean, immersive." Strong: "a night study desk — physical paper notes on dark wood; game cards are paper that lifts and glows at the edge." The concept fixes material, light, texture, and what is *forbidden* to appear.
3. **Run the swap test.** Replace the product name/logo with a competitor's. If the concept and page still work unchanged, there is no concept yet. Rewrite until swapping breaks it.
4. **Name one bold decision + 3 deliberate omissions.** Write down: "What bold decision does this page make that a template would not?" (vertical headline, asymmetric 7/5 grid, full-bleed product with no wrapper box, one loud color and everything else quiet). Then list 3 things templates always do that this page refuses. No concrete answer = stop; do not build.
5. **Lock the system in `DESIGN.md`** (use `08-design-md-generator`): display font with character + text font, palette ≤5 core values + 1 accent, one radius language, one real material/texture, motion score.
6. **Make the product the hero.** A tool/game/app is visible and usable in the first viewport. A landing page explaining a product made of empty boxes is slop.

## Hard rules

- No code before steps 1–5 exist in writing.
- Glow/neon is a rationed accent (≤10% of surface), never paint. Premium is restraint.
- One focal point per viewport; whitespace is a premium material — sections breathe.
- Fundamentals carry the score: design + usability ≈70% of award judging. Effects without type/grid/clarity = shiny slop.
- Every number, testimonial, and claim on the page must be real and sourced. No invented metrics.
- Bans alone create second-order slop (swap blue-glow for cream-terracotta and it is still a template). The concept + rendered result is the gate; bans are only a veto.

## Hard-ban slop list (one occurrence = audit failure)

1. Emoji as UI icons, logos, or buttons.
2. Pill buttons everywhere; every element sharing one radius.
3. Colored glow/box-shadow or neon borders on every card/surface.
4. Blue-purple/cyan gradient as the main background with no material or texture.
5. Two-line headline: line 1 white, line 2 cyan/gradient.
6. Letterspaced eyebrow like "NO X · NO Y · NO Z" above a generic headline.
7. Inter/system-ui as the display font; one font, one weight, for everything.
8. Uniform icon+title+text cards (3-column feature filler).
9. Generated poster/screenshot standing in for the real product preview.
10. Decorative motion with no function (floating blobs, background particles, empty marquee).
11. Mobile as stacked desktop: wrapping nav, broken headline, touch targets <44px.
12. "Premium / AI-powered" claims with no evidence on the page.

## Checklist

- [ ] `REFERENCES.md`: 3 live sites, screenshots, 3 lessons each, access dates
- [ ] One-sentence concept written; swap test fails (good)
- [ ] One bold decision + 3 deliberate omissions written
- [ ] `DESIGN.md` locked before first component
- [ ] Product usable in first viewport
- [ ] Zero hard-ban items in the design

## Anti-patterns

- Starting from a component library's default theme and "customizing colors".
- Moodboard of AI-generated images instead of live sites — you inherit the model's defaults.
- Concept by adjective stack ("sleek, futuristic, immersive") that fits any product.
- Adding 3D/shader/motion to rescue a page with no concept.
- Scoring your own blueprint and calling it premium. Only the real render counts (`07-taste-audit`).

## Verification

- Read the concept sentence aloud with a competitor's name substituted — it must sound wrong.
- Place the first rendered screenshot next to a reference screenshot: name what instantly looks cheaper. That list is the fix list.
- Grep the design/code for hard-ban items (emoji in UI, pill radius tokens, glow shadows) — zero hits.
