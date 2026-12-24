# Examples — proof, not posters

Every example here is a real site built with these skills, shown as it
actually renders. A generated poster pretending to be a preview is exactly
the slop this repo exists to kill, so examples follow a strict format.

## What an example must include

```text
examples/<name>/
  README.md          # the write-up below
  desktop-1440.png   # real screenshot, desktop width
  mobile-375.png     # real screenshot, 375px width
```

And in its `README.md`:

1. **Live URL** (or runnable code in this folder) — verified working.
2. **The bold decision** — the one thing a template would not have done.
3. **Tier used** (0 no-WebGL → 4 WebGPU experiment) and what a low-end
   phone sees instead: GPU-gate fallback and `?gl=0` behaviour.
4. **Measured numbers**, not estimates: LCP, CLS, INP, landing payload,
   with the tool and date measured. Unmeasured = labelled unverified.
5. **Audit scores** from the `07-taste-audit` rubric (Design / Usability /
   Creativity / Content), including the round-1 scores before fixes —
   the before/after is the useful part.
6. **Asset licenses**: every font, model, texture, and shader with source
   + license. No written license = the asset does not ship.
7. **Which skills/prompts** produced it, and where the agent went wrong
   before a human corrected it. Honest failure notes are gold.

## Current examples

None published yet — the first 2–3 proof sites land here with the launch.
Until then, this file is the bar they have to clear. Want to contribute
one? See [../CONTRIBUTING.md](../CONTRIBUTING.md).
