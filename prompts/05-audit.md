# Stage 5 — Taste + performance audit

Goal: judge the real render, not the code and not a checklist. Pairs with
the `06-mobile-375`, `07-taste-audit`, and `05-performance-budget` skills.
Run at least two rounds: screenshot → audit → fix → screenshot again.

## Copy-paste

```text
Audit this site from its real render. Attached: screenshots at 1440px and
375px, plus [URL OR "run it locally and screenshot it yourself"].

Score each axis 0-10 with evidence from the screenshots (point at pixels,
not intentions):
- Design (40%): art direction, typography, spacing, material, hierarchy.
- Usability (30%): can a first-time visitor act in 5 seconds? 375px
  layout designed or stacked? Touch targets, focus states, contrast.
- Creativity (20%): the bold decision — visible, or did it get sanded off?
- Content (10%): real and honest, or filler? Any invented metric,
  testimonial, or price is an automatic fail of this axis.

Pass gate: weighted score >= 7.2 AND no axis below 6.8. Below that, this
is not premium yet — say so plainly, no grade inflation.

Then check, and report pass/fail each:
1. Swap test: could this design sit on a competitor unchanged?
2. Slop scan: emoji UI icons, pills everywhere, neon glow on every card,
   white headline + cyan second line, "NO X · NO Y" eyebrow, filler
   3-column features, generated poster instead of real preview,
   decorative motion, Inter/system display type.
3. Performance: LCP < 2.0s, CLS < 0.05, INP < 100ms, landing <= 2.5MB.
   Report measured numbers, not estimates. Unmeasured = "unverified".
4. Escape hatches: ?gl=0 fallback designed, GPU gate on weak devices,
   reduced-motion settled states, pause-motion control.
5. Console errors, broken interactions, dead buttons. Click everything.

Output: scores with evidence, then a fix list ordered by impact, each fix
small enough to do in one pass. Do not fix anything until I approve the
list. After fixes, re-screenshot both widths and re-score — minimum two
rounds total, compared side by side with the Stage 2 references.
```

## Gate

Weighted ≥ 7.2, no axis < 6.8, performance numbers measured, second round
done. Your own eyes are the final judge — the score is a floor, not proof.
Then [06-ship.md](06-ship.md).
