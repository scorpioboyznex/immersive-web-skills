# Stage 1 — Brief

Goal: turn a vague idea into a brief sharp enough that art direction can
start. No code in this stage. If the `01-art-direction` skill is installed,
the agent should load it; this prompt works without it.

## Copy-paste

```text
You are my creative technologist. Before any design or code, help me write
a one-page brief for an immersive 3D website. Ask me at most 5 questions,
only about things that would change the design. Then write the brief.

What I know so far:
- Product / subject: [WHAT IT IS, ONE LINE]
- Audience: [WHO, AND WHAT DEVICE THEY MOSTLY USE]
- The one action a visitor should take: [SIGN UP / BUY / PLAY / READ / ...]
- Content that actually exists today: [REAL TEXT, IMAGES, DATA — OR "NONE YET"]
- Constraints: [DEADLINE, STACK, BRAND COLORS/FONTS THAT MUST STAY, BUDGET]
- Sites I admire and why: [2-3 URLS + ONE LINE EACH ON WHAT WORKS]

The brief must contain:
1. One-sentence goal a stranger could repeat back.
2. The single bold decision this site will make that a template would not.
   If you cannot name one, say so and propose three candidates.
3. What the hero IS (the product itself, a live scene, an interactive
   object) — never "a headline above a screenshot".
4. Honest content inventory: what is real, what is missing. Invented
   metrics, testimonials, and prices are banned; goals are labelled GOAL.
5. Performance budget we commit to: LCP < 2.0s, CLS < 0.05, INP < 100ms,
   landing payload <= 2.5MB, designed layout at 375px.
6. What we will NOT build (scope cuts that protect quality).

Do not write code, pick fonts, or propose a layout yet. End by asking me to
confirm or correct the brief.
```

## Gate

Move to [02-concept.md](02-concept.md) only when you can say the goal and
the bold decision out loud in one breath each. If either sounds like it
could describe any website, it is not done.
