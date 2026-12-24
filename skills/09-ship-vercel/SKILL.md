---
name: 09-ship-vercel
description: Ship an immersive Next.js site to GitHub and Vercel with a verified live check — production build, environment variables, deployment protection settings, post-deploy render audit, and fix-redeploy loop. Use for every launch and every "final" claim.
---

# 09 — Ship to Vercel (Verified Live)

A deploy is not done when the build turns green. It is done when the live URL renders correctly on desktop and phone, audited as a real page. "It works locally" and "Vercel said Ready" are not evidence.

## When to use

- First launch, every significant update, and before telling anyone a site is live/final.

## Workflow

1. **Pre-flight locally.** Production build passes (`next build`), typecheck and lint clean, no console errors on key routes. Budgets from `05-performance-budget` checked; `?gl=0` fallback and reduced-motion verified.
2. **Repo hygiene.** README present (what it is, stack, how to run, license). Secrets only in environment variables — never committed; `.env*` gitignored; no keys in client code. Third-party notices current (fonts, models, GSAP's non-MIT license — see `03-motion-gsap`).
3. **Visibility decision.** Client/website repos private by default; public only for open-source products meant for promotion. Vercel deploys fine from private repos.
4. **Deploy.** Connect the repo to Vercel (or `vercel deploy --prod`); set env vars per environment (Production/Preview); confirm the framework preset and build command. For client/demo sites, turn Deployment Protection **off** so the client can actually open the link — verify by opening the URL logged-out.
5. **Live check in a real browser.** Open the production URL: desktop 1440 + mobile 375 screenshots, console errors, every interaction (nav, CTA, scene, forms), fallback via `?gl=0`, reduced-motion state. Check the actual domain/URL you will share — not a preview URL that will rot.
6. **Post-deploy audit.** Run `07-taste-audit` on the live render. Bugs/gaps found → fix → redeploy → re-audit. Repeat until clean; only then is it final.
7. **SEO/AEO basics.** Title/meta/OG image per page, `robots.txt` (AI-crawler aware), `llms.txt`, JSON-LD structured data, sitemap. Verify OG preview renders (share-debugger or meta check).
8. **Domain discipline.** Never buy or attach a paid domain without explicit owner approval. A verified `*.vercel.app` URL beats an unapproved purchase.
9. **Report honestly.** Share the live URL only after step 5 passes. State what was verified (routes, viewports, fallback) and what was not (e.g. real-device test pending) — never claim more than the evidence.

## Hard rules

- No "live/final" claim before the production URL is opened and screenshotted.
- No secrets in the repo or client bundle; rotate anything that ever touched git history.
- Deployment Protection setting matches the audience: public demo = off, verified logged-out.
- Every deploy gets the audit loop; a fix deploy is re-audited, not assumed.
- Rollback path known: previous deployment promotable in Vercel if the new one breaks.

## Checklist

- [ ] Local production build + typecheck + lint clean
- [ ] README + licenses/notices current; no secrets committed
- [ ] Repo visibility decided; env vars set per environment
- [ ] Deployed to Production; protection setting verified logged-out
- [ ] Live screenshots 1440 + 375; console clean; interactions tested
- [ ] `?gl=0` fallback + reduced-motion checked live
- [ ] Taste audit on live URL passed or fixes redeployed
- [ ] Meta/OG/robots/llms.txt/JSON-LD/sitemap verified
- [ ] Report states verified vs. unverified plainly

## Anti-patterns

- Sharing the preview URL as "the site".
- Client link behind Vercel login wall nobody tested logged-out.
- Env var set in Preview only; production silently broken.
- "Deployed, done" with no screenshot, no mobile check, no console look.
- Buying a domain on impulse during launch excitement.

## Verification

- Production URL opened fresh (logged-out/incognito): renders, interactive, no console errors.
- Screenshots archived with the audit; gate result recorded (`07-taste-audit`).
- Lighthouse on the live URL within budget (`05-performance-budget`).
