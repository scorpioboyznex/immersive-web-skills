# Stage 4 — Motion

Goal: motion as a system with a written score, not decoration sprinkled
per component. Pairs with the `03-motion-gsap` skill. Note: GSAP is free
under its Standard License but is **not MIT** — see
[`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md).

## Copy-paste

```text
Implement the motion system from the motion score in DESIGN.md.

[PASTE DESIGN.md MOTION SCORE OR POINT TO THE FILE]

Rules:
1. One motion gate for the whole site:
   motionAllowed({ reduced, paused, hidden }) — every animation checks it.
   Ship a visible Pause/Resume motion control; persist the choice in
   localStorage. When motion is off, write final values immediately —
   never leave an element mid-animation.
2. Lifecycle per element: mount -> intro -> settled -> outro -> leave.
   "Finish leaving before starting to arrive" — no overlapping entrances
   fighting exits.
3. DOM motion from one motion-score file (durations, easings, staggers as
   data) driven by WAAPI where possible; GSAP for scroll scrub and
   timelines; R3F/useFrame for 3D. Do not mix three systems on one element.
4. Motion must explain something: hierarchy, cause/effect, spatial
   continuity, or feedback. If removing an animation loses no meaning,
   remove it.
5. Keyboard-first: Enter opens what the screen promises, Escape always
   goes back, skip link present, focus visible at all times. Motion never
   traps focus or delays interaction (INP < 100ms).
6. Scroll effects must not hijack scrolling, break find-in-page, or move
   content the user is reading. CLS stays < 0.05 with motion on AND off.
7. 60fps on a mid-range phone or the effect gets simplified. Animate
   transform/opacity; layout-thrashing properties need written justification.

Deliver: the motion-score file, the gate + pause control, and a list of
every animation with its purpose in five words or fewer. Flag any you
could not justify — we will cut those.
```

## Gate

Pause control works, reduced-motion shows settled final states, and every
animation has a stated purpose. Then [05-audit.md](05-audit.md).
