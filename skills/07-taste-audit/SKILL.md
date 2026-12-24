---
name: 07-taste-audit
description: Audit the real rendered page with a second pair of eyes using the award rubric — Design 40, Usability 30, Creativity 20, Content 10, gate weighted 7.2 with no axis under 6.8. Use when auditing after every build iteration and before calling anything premium or final.
---

# 07 — Taste Audit (Real Render, Second Eyes)

An AI scoring its own blueprint is a closed loop: same taste grading itself. This skill breaks the loop — judge screenshots of the real page, with a reviewer who did not build it, against a weighted rubric with a hard gate.

## When to use

- After the first build, after every fix round, and on the live deployed URL before "final".
- Whenever someone is about to claim "premium", "award-grade", or "done".

## The rubric (score each axis 0–10 from the screenshots)

| Axis | Weight | Judged from the render |
|---|---|---|
| Design | 40% | Type, grid, color, consistency — does it look like one art director's hand? |
| Usability | 30% | Would a stranger understand and use it in 5 seconds? Mobile included. |
| Creativity | 20% | Is there a bold decision a template would not take? |
| Content | 10% | Specific, honest copy — or filler? |

**Gate: weighted total ≥7.2 and no axis <6.8.** (Calibrated to real award winners, who typically land ~7.3–7.5 — 8.5+ self-scores are fantasy.) Below gate = not premium yet; name the 3 highest-impact fixes.

## Workflow

1. **Capture the real render.** Screenshots of the actual page: desktop 1440, mobile 375, plus key interaction states (hover/menu/scene live + fallback `?gl=0`, reduced-motion). Real content, real data — no lorem, no generated poster standing in for the product.
2. **Second eyes.** The auditor is not the builder (different person, agent lane, or at minimum a fresh session with no build context). The auditor reads the images, not the code or the plan.
3. **Score and name specifics.** Every score cites visible elements: "headline tracking too loose at 375", "three identical cards, icon+title+text". Vague praise ("looks modern") is rejected.
4. **Mandatory audit output:**
   - 1 strongest thing
   - 3 cheapest-looking things (specific, element-level)
   - 1 bold decision that lands — or "none" (which fails Creativity)
   - Hard-ban check from `01-art-direction` (any hit = automatic fail regardless of score)
   - Side-by-side vs. the reference sites: "next to the reference, what instantly looks cheaper?"
5. **Fix → re-screenshot → re-audit.** Minimum 2 rounds before showing as "done". Each round, the fix list comes from the audit, not from the builder's preferences.
6. **Deploy → audit the live URL → fix → redeploy** until clean. Local-only audit does not count as final.
7. **The human is the final judge.** Internal scores are a working tool, never presented as proof of premium. Show the render; let the owner's eyes decide.

## Hard rules

- No audit from code, blueprint, or checklist — screenshots of the real render only.
- Builder never audits their own work as the deciding score.
- One hard-ban slop item (`01-art-direction`) fails the audit outright.
- Scores without element-level evidence are invalid; re-audit.
- A buried, faked, or credential-gated feature counts as absent. If it is not visible and usable in the render, it does not exist.
- Do not inflate: if it would not survive being placed next to the reference sites, say so.

## Checklist

- [ ] Screenshots: 1440 + 375 + key states + fallback + reduced-motion
- [ ] Auditor ≠ builder
- [ ] Axis scores with element-level evidence; weighted total computed
- [ ] Gate checked: ≥7.2 total, no axis <6.8, zero hard-bans
- [ ] 1 strongest / 3 cheapest / 1 bold decision named
- [ ] ≥2 fix rounds completed; live URL audited after deploy

## Anti-patterns

- "QC clean" from console-error checks presented as quality.
- Ensemble of models voting on a text description of the page.
- Auditing the Figma/mock instead of the shipped render.
- Fixing only what is easy while the 3 cheapest things survive every round.
- Calling it premium at 6.5 because the deadline is near. Ship it honestly labeled, or fix it.

## Verification

- Audit document exists with screenshots attached, scores, gate math shown.
- Fix rounds traceable: audit list → changes → new screenshots.
- Final claim matches evidence: below gate = "shipped, not yet premium", said plainly.
