---
name: 05-performance-budget
description: Enforce a performance budget stricter than award sites — LCP under 2.0s, CLS under 0.05, INP under 100ms, page-weight caps, bundle and texture budgets for 3D/shader sites. Use when preparing launch, when adding effects, and whenever a page feels heavy on a phone.
---

# 05 — Performance Budget

Most award-winning sites fail Core Web Vitals on mobile — that is their weakness and your opening. Usability is ~30% of award judging and speed is usability. This skill sets budgets *stricter* than the award average and treats every effect as spending from them.

## The budgets (mobile, mid-range Android, Slow 4G profile)

| Metric | Budget |
|---|---|
| LCP | < 2.0s |
| CLS | < 0.05 |
| INP | < 100ms |
| Landing page weight | ≤ 2.5MB |
| 3D product page weight | ≤ 5MB |
| Initial JS (gzip, landing) | ≤ 200KB before lazy chunks |
| Hero texture / model | ≤ 1MB each after compression |

Budgets are gates, not aspirations: a change that breaks one needs a written trade-off decision, not a shrug.

## When to use

- Project setup (set budgets before the first effect), pre-launch, and every time an effect/library/asset is added.
- A page "feels heavy", scroll janks, or the phone gets warm.

## Workflow

1. **Measure first.** Lighthouse mobile + a real-device or throttled run; record LCP element, CLS sources, long tasks. Never optimize by vibes.
2. **Protect LCP.** The LCP element is text or a poster image — never a canvas, never a JS-rendered headline. Preload the hero font subset and poster; `font-display: swap`; self-host fonts, subset to used glyphs, one display + one text family.
3. **Lazy-load everything heavy.** three.js/R3F/OGL/GSAP chunks load after first paint or on intersection (`next/dynamic`, dynamic `import()`). Audit the initial route payload; a 600KB library for one hero effect must justify itself against the OGL/CSS alternative.
4. **Images sized honestly.** AVIF/WebP, `srcset` for 375/768/1440, explicit width/height (CLS), `loading="lazy"` below the fold, no 4000px image in a 400px slot.
5. **3D asset discipline.** Models: Draco/meshopt compression, decimated to the tier. Textures: KTX2/Basis, ≤2048px desktop / ≤1024px mobile, power-of-two where mipmaps matter. HDRIs: small (≤1k) or baked. Every asset's size is known before it merges.
6. **Main-thread hygiene.** No long tasks >50ms during scroll/interaction: transform/opacity animation only (`03-motion-gsap`), no setState in `useFrame`, debounce resize, passive scroll listeners, workers for heavy compute.
7. **Reserve space.** Aspect-ratio boxes for canvas/media, skeleton or poster with final dimensions — CLS from a popping-in 3D scene is a self-own.
8. **Gate in CI.** Lighthouse CI or bundle-size check with the budgets above; a red budget blocks merge like a failing test.

## Hard rules

- No effect ships without its cost known: KB, GPU, main-thread. "It looked fine on my laptop" is not data.
- Canvas is never the LCP element; poster/text paints first.
- Fonts: subset, self-hosted, swap; max 2 families, weights actually used.
- Third-party scripts (analytics, chat, embeds) load after interaction or idle — they do not get to spend the LCP budget.
- A loader animation is not a performance strategy.

## Checklist

- [ ] Budgets written in the repo; CI check enforces them
- [ ] LCP element identified, preloaded, not a canvas
- [ ] Heavy chunks lazy; initial JS within budget
- [ ] Images AVIF/WebP, responsive, dimensioned
- [ ] Models/textures compressed and size-listed
- [ ] No long tasks during scroll; CLS sources zeroed
- [ ] Third parties deferred

## Anti-patterns

- Full three.js + postprocessing in the initial bundle for a background.
- 4K textures, uncompressed GLB, 8MB HDRI "for realism".
- Google Fonts with 6 weights × 2 families, render-blocking.
- Autoplay hero video at desktop bitrate on mobile data.
- Optimizing after launch "when there's time" — there isn't; budget from day one.

## Verification

- Lighthouse mobile (Slow 4G, 4× CPU): LCP/CLS/INP within budget, screenshot the report.
- Bundle analyzer output checked: lazy chunks actually lazy.
- Real mid-range phone over mobile data: first paint fast, scroll smooth, no heat after 60s.
- Re-run after every effect addition; budget regressions are bugs.
