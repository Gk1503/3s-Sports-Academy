# Release checklist

Status as of 15 October 2026 (afternoon). **Nothing is deployed.** "Verified" means checked locally against a production
build, a local MongoDB and an isolated test API; every live-environment item is still open. How-to steps are in
`docs/DEPLOYMENT.md`; security details in `docs/SECURITY_REVIEW.md`.

## Launch blockers

| # | Blocker | Type |
|---|---|---|
| B1 | MongoDB Atlas cluster, least-privilege user, network access, Cloud Backup enabled, **restore tested** (DEPLOYMENT §1) | Requires user action |
| B2 | Render account with billing, a paid instance type with the persistent disk, service created from `render.yaml`, `MONGODB_URI` and `CLIENT_ORIGINS` set (DEPLOYMENT §2) | Requires user action |
| B3 | `npm run seed` and `npm run create-admin` run once from the Render shell (DEPLOYMENT §2 step 6) | Blocked by B1–B2 |
| B4 | Real Render address added to the `/api` and `/uploads` rewrites in `frontend/vercel.json`, Vercel project created with `VITE_SITE_URL` (DEPLOYMENT §3) | Blocked by B2, then user action |
| B5 | Production domain confirmed; if it is not `3s-sports.vercel.app`, update `robots.txt`, `sitemap.xml` and the absolute URLs in `index.html` | Requires user action |
| B6 | `TRUST_PROXY` measured and the spoofing check passed (DEPLOYMENT §4) | Blocked by B4 |
| B7 | Public content reviewed and approved by the academy (list below) | Requires user action |
| B8 | Staging smoke test below passed and recorded | Blocked by B1–B6 |

## Decisions needed from the academy

- **Senior coach enrolment rule** (SECURITY_REVIEW L8): may a senior coach add *any* student to their own batches, only
  students without an active batch, or should only admins enrol? Current behaviour: any student.
- **Slideshow pause control:** it was removed at your request. A slideshow that moves for more than 5 seconds without a
  pause control fails WCAG 2.2.2 (Pause, Stop, Hide). Reduced-motion visitors get a still photo. This is a known,
  accepted accessibility gap; restore the control if accessibility conformance matters for the academy.
- **Newsletter:** the footer sign-up form was removed. Existing subscribers are kept (Portal → Settings → Subscribers,
  CSV export); the API endpoint remains but nothing on the site links to it.

## Public-content review (academy)

- [ ] Facility descriptions and program objectives (written for the rebuild, not from the original site)
- [ ] YouTube URL ends with a dot (`@3S_Sports_Academy.`), as recovered; confirm or correct in Settings
- [ ] Map location and the street address now in the seed content and footer
      (`Jhansi Ki Rani Maidan, Sector 9, Sanpada, Navi Mumbai - 400705`); confirm it is correct
- [ ] Phone and email in Settings → Contact
- [ ] Testimonials: confirm permission for each before ticking "consent confirmed" (hidden until then)
- [ ] Academy statistics: hidden until real numbers are entered; do not publish estimates
- [ ] Coach qualifications, fees, schedules and age groups: only what the academy confirms
- [ ] Privacy and Terms pages: read and approve the wording (they describe data the forms collect)
- [ ] Homepage photos: the academy is happy to show the people in them publicly

## Verified locally

| Area | Command / method | Result |
|---|---|---|
| Backend tests | `npm test` (in `backend/`) | 32 / 32 pass (29 existing + 3 new regression tests) |
| Role and scope enforcement | direct API probe, all 4 roles + anonymous | 73 / 73 pass |
| Dependencies | `npm audit` (backend, frontend) | 0 vulnerabilities |
| Lint | `npm run lint` | backend clean; frontend 0 errors, 2 warnings (React Compiler skips two forms using `watch()`; no runtime effect) |
| Production build | `npm run build` | succeeds |
| Browser e2e | `npm run test:e2e` (isolated API with `RATE_LIMIT_PUBLIC_FORMS=1000 RATE_LIMIT_API=100000`) | 33 / 33 pass, including 7 intro tests and 2 new slideshow tests |
| Intermittent coach test | reproduced by exhausting the 1000/15 min API limit | root cause: shared rate limit in long runs; fixed with `RATE_LIMIT_API` for test runs and a stronger assertion |
| Forced password change | backend test + browser check | enforced by the API; portal flow has no failed requests |
| Hero video setting | e2e: set video → video shown; clear → slideshow back | works |
| Horizontal overflow | 1024–1440 px and 390 px | none |
| Layout shift (CLS) | Chrome PerformanceObserver | home 0.023 mobile / 0.003 desktop; about, contact 0.000; gallery 0.056 mobile (all "good" < 0.1) |
| Homepage load, phone (slow 4G, 4× CPU) | Chrome + CDP throttling | LCP ~1.9 s, 672 KB in the first 6 s after load (was 1,260 KB with the eager slideshow) |
| Secrets | `git ls-files` scan | none committed; `.env` files ignored |

Lighthouse was not run (not installed). The numbers above come from Chrome's performance APIs and single runs, so expect
some variation.

## Not verified (needs the live environment)

HTTPS and `Secure` cookies; CORS with the real origin; the Vercel proxy; real client IPs; uploads surviving a restart on
the Render disk; Atlas connectivity and backups; production logging; email delivery (if SMTP is configured).

## Should fix before launch (not blockers)

- Content-Security-Policy in `frontend/vercel.json`, tested on a preview deployment (SECURITY_REVIEW L4).
- Uptime monitoring on `/api/health` and an alert email in Render.

## Safe to defer

Online payments (manual recording works); email password reset (admin reset works and now forces a change server-side);
automatic fee reminders (manual works); newsletter sending; cloud object storage (only without a persistent disk);
Redis rate limiting (only with more than one API instance); revoking tokens on plain logout (L6); pre-rendering.
The cricket intro exists as a self-drawing pencil batter (`IntroGate.jsx`), not a rolling ball; a different intro would
be a later, optional phase.

## Staging smoke test (after deploy; record date, tester and result)

Public site
- [ ] `/`, `/about`, `/gallery`, `/contact`, `/join` load directly and after refresh; images load; no console errors
- [ ] Intro plays once on a fresh homepage load, Skip works, and it does not appear on other pages or the portal
- [ ] Contact and registration forms submit and appear in Portal → Enquiries
- [ ] Unknown URL shows the 404 page

API and security
- [ ] `https://SITE/api/health` → `"db":"up"` (through Vercel)
- [ ] Login cookie shows `HttpOnly; Secure; SameSite=Lax` (dev tools → Application → Cookies)
- [ ] `curl -X POST https://SITE/api/auth/login` without `X-Requested-With` → 403
- [ ] Client IP and spoofing checks (DEPLOYMENT §4) pass; the 11th form post from one network is refused, another network is not
- [ ] `CLIENT_ORIGINS` contains only the real origins

Portal
- [ ] Admin signs in with the temporary password and is forced to change it
- [ ] Create a senior coach, a coach and an athlete; each sees only their menu and data
- [ ] Upload a gallery image, **restart the Render service**, the image is still visible
- [ ] Record a payment and open the receipt
- [ ] Remove the smoke-test accounts and records afterwards

Never use real students' personal data in screenshots or test records.

## Rollback

- Frontend: Vercel → Deployments → promote the previous deployment.
- API: Render → Deploys → redeploy the previous commit. `sync-indexes` changes only indexes (it builds missing ones and
  drops ones no longer in the schema), never documents.
- Database: restore the pre-launch Atlas snapshot into a new cluster and point `MONGODB_URI` at it.
