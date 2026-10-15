# Security review — 14 October 2026

Scope: the Express API (auth, authorization, validation, uploads, storage, configuration), the React frontend
(public site and portal), dependencies, and repository hygiene. This was a focused code review backed by automated
tests. It is not a penetration test, and passing tests do not prove the application is free of vulnerabilities.

## Summary

| Severity | Found | Fixed | Open |
|---|---|---|---|
| Critical | 0 | – | – |
| High | 0 | – | – |
| Medium | 3 | 3 | 0 |
| Low | 5 | 2 | 3 (documented) |
| Informational | 6 | – | – |

## Medium

**M1. Production could start with insecure session cookies (fixed).**
`COOKIE_SECURE=false` in production only logged a warning, so a misconfigured deploy could send the session cookie over
plain HTTP. The API now refuses to start in production unless `COOKIE_SECURE=true` (`backend/config/env.js`).

**M2. Testimonials could be shown publicly without consent (fixed).**
Any testimonial marked "published" appeared on the website. That includes the three recovered from the old site, whose
consent status is unknown. Testimonials now have a `consentConfirmed` flag. Public endpoints return only published *and*
consent-confirmed items, so existing records stay hidden until an admin confirms. Covered by
`tests/security.test.js › content safety`.

**M3. Non-atomic student creation left orphan login accounts (fixed).**
When "create student + login + assign batch" failed at the batch step (for example, a full batch), the request returned an
error but the student profile and an athlete login with an unseen temporary password already existed. Batch capacity and
status are now checked before anything is created, and a late failure rolls back both records
(`controllers/students.controller.js`). Covered by `tests/security.test.js › student creation`.

## Low

**L1. Storage path guard could match sibling directories (fixed).**
The local storage driver checked `dest.startsWith(root)`, so a crafted key such as `../uploads-old/file` passed the
check. Only an admin can supply image keys. Both `put` and `remove` now resolve the path and require it to start with
`root + path.sep`. Covered by `tests/security.test.js › storage driver`.

**L2. Partial settings updates wiped sibling fields (fixed, data integrity).**
`PATCH /api/settings` with `{ hero: { title } }` replaced the whole `hero` section and dropped `hero.image`. Sections are
now merged one level deep. Covered by `tests/security.test.js › settings updates`.

**L3. Rate-limit counters are in memory (open, documented).** Counters reset on restart and are per instance. A deployment
with several API instances needs a shared store (for example Redis via `rate-limit-redis`). `TRUST_PROXY` must match the
number of proxies, or rate limiting keys on the proxy's IP.

**L4. No Content-Security-Policy on the frontend (open, recommended).** `frontend/vercel.json` sets several security
headers but no CSP. A CSP should allow `'self'`, the API origin (if cross-origin), the Google Maps embed (`frame-src`),
and the inline JSON-LD script (hash). Test it in a preview deployment before enforcing.

**L5. Long-lived sessions (open, acceptable).** JWTs last 7 days (`JWT_EXPIRES_IN`) with no idle timeout or refresh rotation.
Revocation works through `tokenVersion` (logout-all, password or role change, deactivation). Shorten the lifetime if
devices are shared.

## Informational (verified)

- **Dependencies:** `npm audit` reports 0 known vulnerabilities in `backend` and `frontend` (run 14 Oct 2026).
- **Secrets:**
  - The repository has no commits yet, and `.env` / `.env.*` are git-ignored (`.env.example` contains placeholders only).
  - No secret is exposed in frontend code: the only `VITE_` variables are the API base URL and the public site URL.
  - Startup validation prints variable names, never values.
  - **No secrets require rotation** based on this review. If a `.env` file was ever shared, rotate `JWT_SECRET`, which
    invalidates all sessions.
- **Verified by the 29 backend tests:**
  - Passwords are hashed with bcrypt (cost 12), password hashes are never returned, and unknown-user logins take the
    same time as real ones.
  - Login is rate-limited and requires the CSRF header.
  - A strict CORS allow-list is in place, and errors don't leak internal details.
- **Authorization is enforced on the server:**
  - by role (route middleware) and by resource scope (coach → own batches, athlete → own records)
  - out-of-scope resources return 404
  - the UI guards are convenience only
- **Uploads:**
  - JPEG/PNG/WebP only, with a size cap
  - every file is decoded and re-encoded by Sharp (so non-images fail and EXIF is stripped)
  - stored under random keys; SVG uploads are not accepted
- **Inline HTML:** `dangerouslySetInnerHTML` is used only for the bundled, first-party illustration SVGs.
- **Repository hygiene:** `.gitignore 2` and `package 2.json` at the repo root are leftovers from the original Create React
  App project. They contain no secrets and were removed on 15 October 2026.
- **Demo data:** demo accounts (`demo.*`, shared password) exist only in the local development database. The seed script
  refuses `--demo` when `NODE_ENV=production`.

## Re-verification and follow-up — 15 October 2026

Re-ran `npm audit` (0 vulnerabilities, backend and frontend), the backend suite (now 32 tests, all pass) and a direct API
probe as anonymous, admin, senior coach, coach and athlete (73 checks, all pass: role gates, out-of-scope records return
404, athletes see only their own fees/receipts/attendance/performance/matches, CSRF header required, CORS allow-list,
cookie flags, NoSQL operators rejected). No critical or high issues were found.

| ID | Severity | Finding | Status |
|---|---|---|---|
| M4 | Medium | PATCH requests reset unsent fields to schema defaults | **Fixed** |
| L6 | Low | Plain logout does not revoke the JWT | Open, documented |
| L7 | Low | Forced password change enforced only in the UI | **Fixed** |
| L8 | Low / ambiguous | Senior coaches can enrol any student into their own batches | Open, **needs the academy's decision** |
| L9 | Low | Editing a performance record could move it to an unscoped batch | **Fixed** |
| L10 | Low | Rate limiting depends on `TRUST_PROXY` matching the real proxy chain | Open, verify after deploy |

**M4. PATCH requests reset unsent fields to defaults (fixed, data integrity / exposure).** Update endpoints validate with
`schema.partial()`, but zod still applies defaults to absent fields. `PATCH /api/performance/:id` with only
`{ observations }` wiped the record's metrics, and `PATCH /api/announcements/:id` with only `{ pinned: true }` reset the
audience to empty, which means "everyone", so a staff-only announcement became visible to athletes. The portal's edit
forms send every field, so this was reachable through direct API calls (coach for performance records, admin for
announcements). `middleware/validate.js` now keeps only the fields actually sent in a PATCH body. No PATCH schema renames
keys, so this is safe for every update route. Covered by `tests/security.test.js › partial updates`.

**L6. Plain logout does not revoke the JWT (open).** `POST /api/auth/logout` clears the cookie, but a copied token stays
valid until it expires (7 days). "Sign out everywhere" (`/auth/logout-all`), a password change or reset, a role change and
deactivation all revoke it through `tokenVersion`; the test for logout-all now also asserts that the old session is
refused. Making plain logout revoke would either sign the user out on every device or need a server-side token denylist.
The cookie is HttpOnly, so this matters only if a token was already stolen. Shorten `JWT_EXPIRES_IN` if devices are shared.

**L7. Forced password change enforced only in the UI (fixed).** While `mustChangePassword` is set (admin-created account
or admin reset), `authenticate` now refuses every call except `/auth/me`, `/auth/change-password` and `/auth/logout-all`
with `403 PASSWORD_CHANGE_REQUIRED`. The portal already sends such users to the account page; the notification bell no
longer polls until the change is made. Verified in a browser: no failed requests or console errors, and full access after
the change. Covered by `tests/security.test.js › temporary passwords`.

**L8. Senior coach enrolment scope (open, business rule needed).** `POST /students/:id/enrollments` and
`POST /batches/:id/students` check that the batch is in the senior coach's scope but not the student, so a senior coach can
add any student in the academy to one of their batches (and then sees that student). This may be intended, because
placing new or transferring students requires it. **The academy should decide**: (a) keep as is; (b) senior coaches may
enrol only students who have no active batch; or (c) only admins enrol. Not changed until then.

**L9. Performance record batch change (fixed).** `PATCH /performance/:id` now checks access to a changed `batch`.
Covered by `tests/security.test.js › a coach cannot move a performance record…`.

**L10. Client IP behind proxies (open, deployment).** All limits key on `req.ip`, derived from `X-Forwarded-For` using
`TRUST_PROXY`. Verified locally with a forged header `6.6.6.6, 203.0.113.7`: `TRUST_PROXY=1` yields `203.0.113.7`
(correct for one proxy); `2` yields the forged `6.6.6.6`; `0` yields the proxy's own address. With Vercel → Render the
right value must be measured after deploy (DEPLOYMENT.md section 4). Too low makes every visitor share one bucket; too
high lets clients spoof their IP. Also new: `RATE_LIMIT_API` (default 1000 per 15 minutes, unchanged) so local e2e runs can
raise the general limit; the intermittent e2e failure was this limit being exhausted by repeated runs from one IP.
