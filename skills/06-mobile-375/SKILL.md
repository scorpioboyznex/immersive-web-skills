---
name: 06-mobile-375
description: Design and verify the 375px mobile experience as a first-class layout — content order, thumb zone, touch targets, type scale, and WebGL survival on mid-range phones. Use for every immersive site; mobile is a design, not a shrinkage.
---

# 06 — Mobile 375

375px is where most visitors actually meet your site, and where immersive sites die: stacked desktop, wrapping nav, furnace-hot WebGL, hover-only interactions. Mobile is designed, not shrunk.

## When to use

- Every build, from wireframe to audit. Check at 375px before calling anything done.
- Any 3D/shader/motion feature: its mobile behavior is designed explicitly, not inherited.

## Workflow

1. **Reorder content for one column with intent.** Decide the mobile story order: what is the single primary action per screen? Desktop's side-by-side becomes a sequence — write that sequence down; do not let DOM order decide by accident.
2. **Thumb zone first.** Primary CTA reachable in the lower half; sticky action bar if the page is long and action-driven. Nothing essential in the top corners except nav/close.
3. **Touch targets ≥44×44px**, spacing between them ≥8px. Hover states are enhancement only; every hover-revealed action has a tap-visible equivalent.
4. **Type that survives.** Display headline uses `clamp()` with a mobile floor that does not break words ugly; `text-wrap: balance`; measure 45–75ch on desktop becomes full-width with honest padding (16–20px) on mobile. Test the longest real headline, not lorem.
5. **Nav designed, not wrapped.** A deliberate mobile nav (compact bar + menu) — never desktop links wrapping into two rows. Menu opens/closes with keyboard and screen-reader sanity; focus trapped while open, Escape closes.
6. **WebGL survival rules.** DPR capped lower than desktop, postprocessing reduced/off, texture sizes halved, particle/instance counts tiered by device (`02-3d-scene-r3f`, `04-shader-ogl`). If the scene cannot hold ≥30fps on a mid-range phone, mobile gets the designed fallback — proudly, not apologetically.
7. **Respect the collapsing URL bar.** Use `svh`/`dvh` units for full-screen sections; ScrollTrigger pins tested with bar collapse; no layout jump when chrome hides.
8. **Inputs and forms:** correct `inputmode`/`autocomplete`, font-size ≥16px on inputs (prevents iOS zoom), labels visible, errors inline. One column, big targets.
9. **Safe areas:** `env(safe-area-inset-*)` padding for sticky bars and full-bleed canvas UI.

## Hard rules

- Screenshot at 375px is a release gate (`07-taste-audit`); "responsive" claimed without it is fiction.
- No horizontal scroll, no clipped headline, no overlapping sticky elements — ever.
- One primary action per screen; secondary actions visually demoted.
- Nothing essential requires hover, right-click, or precision pointing.
- Motion on mobile: reduced distances/durations; pinned scroll stories shortened or converted to stacked sections under reduced-motion or small screens when they fight reading.
- Data respect: heavy media behind poster/tap on mobile when it exceeds budget (`05-performance-budget`).

## Checklist

- [ ] Mobile content order written and implemented
- [ ] Primary CTA in thumb zone; targets ≥44px
- [ ] Headline tested with longest real copy at 375px
- [ ] Mobile nav deliberate; focus/Escape handled
- [ ] WebGL tiered or fallback on mid-range phone, ≥30fps or fallback
- [ ] `dvh`/`svh` used; URL-bar collapse tested
- [ ] Inputs: 16px+, inputmode, autocomplete, inline errors
- [ ] Safe-area padding on sticky/full-bleed UI

## Anti-patterns

- Desktop layout with `flex-direction: column` and hope.
- 12px tap targets, icon-only buttons without labels.
- Hero 3D that heats the phone and drains battery for decoration.
- Text over busy shader at 375px with contrast checked only on desktop.
- Carousel as a dumping ground for content that should be a list.
- "Download our app" interstitial before content.

## Verification

- Real screenshot at 375×812 (and a shorter viewport, e.g. 375×667): read it as an image, name what looks cheap.
- Thumb test: complete the primary action one-handed.
- Mid-range Android (or throttled profile): scroll smooth, scene ≥30fps or fallback shown, no heat.
- Keyboard/zoom test: 200% zoom, content still usable.
