# Stage 6 — Ship

Goal: deployed, verified live, and re-audited after deploy. A deploy is
not "final" until the post-deploy audit passes. Pairs with the
`09-ship-vercel` skill.

## Copy-paste

```text
Ship this site and verify it live. Target: [VERCEL / OTHER HOST],
repo: [GITHUB REPO OR "create one"], domain: [EXISTING DOMAIN OR
"platform subdomain — do not buy a domain"].

Before deploying:
1. Production build passes clean; no console errors in the built site.
2. AEO/SEO basics present: llms.txt, AI-aware robots.txt, JSON-LD per
   page, real title/description/OG image (screenshot of the real site,
   not a generated poster).
3. Every third-party asset and library listed with its licence
   (remember: GSAP is Standard License, not MIT). Anything without a
   written licence gets removed or replaced before deploy.
4. Env vars and secrets server-side only; nothing secret in client code.

Deploy, then verify — never claim live before checking:
5. Open the live URL in a real browser at desktop width and 375px.
   Screenshot both. Exercise every interaction, including ?gl=0,
   pause-motion, and keyboard navigation.
6. Measure the live performance budget: LCP < 2.0s, CLS < 0.05,
   INP < 100ms. Report measured numbers.
7. Re-run the Stage 5 audit against the live site. If anything regressed
   versus local, fix, redeploy, and re-audit. Repeat until clean.

Report back: live URL, repo URL, both screenshots, measured numbers,
licence list, and anything you could not verify — labelled unverified,
never guessed.
```

## Gate

Live URL verified in a real browser, post-deploy audit clean, numbers
measured. Now it is final.
