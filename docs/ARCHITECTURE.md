# Architecture

## Overview

```
Browser ──► Frontend (Vite SPA on Vercel)
              │  /api/*  (same-origin via Vercel rewrite, or cross-origin with CORS)
              ▼
            Express API ──► MongoDB (Atlas)
              │
              └─► Storage driver (local disk today; S3/Cloudinary pluggable)
```

The public website and the management portal are one React app. Public pages read published content from `/api/public/*` and `/api/<resource>/public`. Portal pages use authenticated endpoints.

## Data model

```
User ─┬─< StudentProfile (optional login; one user ↔ one student)
      └── CoachProfile (private: specializations, availability, supervisor → User[senior_coach])
                 └── publicProfile → CoachPublicProfile (website card; no private data)

Program ──< Batch (coach → User, assistantCoaches → [User], days/times, capacity, status)
StudentProfile >──< Batch   via BatchEnrollment (status active|ended; unique active pair)

Batch ──< TrainingSession (objectives, drills, coachNotes [staff only])
Attendance: (batch, student, date, sessionKey) UNIQUE   sessionKey = "regular" | TrainingSession id
            status, note, markedBy, history[] (corrections)

PerformanceMetric (configurable keys per category)
PerformanceRecord: student, category, date, metrics[{key,value}], batch?/session?/match?, recordedBy

FeePlan ──< FeeAssignment (student, amountDue, discount, amountPaid [cached], dueDate, status)
FeeAssignment ──< PaymentTransaction (payment | refund | reversal, receiptNumber UNIQUE,
                                      idempotencyKey UNIQUE, (method, reference) UNIQUE for payments)

Tournament ──< Match (squad[{student, role, isCaptain}], result, internalNotes [never public],
                      isPublished, resultPublished)

Content: Program, CoachPublicProfile, Facility, Testimonial, GalleryCategory ──< GalleryItem, Event,
         SiteSettings (singleton "site"), Subscriber
Communication: Announcement (audience roles/batches, isPublic), Notification (per user, TTL 180d)
Enquiry (type registration|contact|program|event, status, notes[], fingerprint for de-dup)
AuditLog (actor, action, entity, entityId, changes)
Counter (atomic sequences for student codes and receipt numbers)
```

Notes:
- **Money** is stored as integer **paise**. The API accepts rupees in request bodies and converts them.
- **Days** (attendance, due dates, DOB) are stored at UTC midnight so a "day" is a stable key.
- **Fee status** is derived on the server from the transaction ledger (`services/fee.service.js`). The client never sets payment status. Overdue status is refreshed before fee queries.
- **Images** are stored by the storage driver. Documents hold only `{url, thumbUrl, key, provider}`. Seed photos use `provider: "static"` and live in `frontend/public/media`, so they are never deleted from disk.

## Content rules worth knowing

- **Testimonials** are public only when `isPublished` **and** `consentConfirmed` are true (the admin confirms permission was obtained).
- **Site settings** sections (`hero`, `about`, `contact`…) are merged one level deep on `PATCH /api/settings`; image refs replace whole.
- **Hero video** URLs live in `settings.hero.video` (site paths or https only); the homepage falls back to the bundled photo montage.

## Access control

1. `authenticate` reads the JWT from the httpOnly cookie, then loads the user and rejects the request if the user is inactive or the token version changed.
2. `authorize(...roles)` restricts each route by role.
3. `services/access.service.js` enforces **resource scope**:
   - coach → batches they lead or assist
   - senior coach → their own batches plus batches of coaches they supervise
   - athlete → their own student profile
   - Students in scope are those actively enrolled in those batches.
4. Out-of-scope resources return **404**, not 403, so they don't reveal that the record exists.
5. Field-level privacy:
   - coaches don't receive a student's `address` or admin `notes`
   - athletes don't receive training `coachNotes` or match `internalNotes`
   - public match endpoints never select squad or internal notes, and hide results until `resultPublished`

## Security measures

- Passwords use bcrypt (cost 12) and are never returned in responses (`select: false` plus a toJSON transform). Logins for unknown users use a dummy hash so response times match.
- JWT (HS256) is stored in an httpOnly cookie. `tokenVersion` revocation covers logout-all, password change, role change and deactivation. Temporary passwords force a change at first login.
- CSRF: state-changing requests must include `X-Requested-With: XMLHttpRequest`, which forces a CORS preflight that the origin allow-list rejects for other sites.
- Helmet headers, CORS allow-list, JSON body limit (200 kB), and Zod validation on every input (params, query, body). Regex search input is escaped.
- Rate limits:
  - global API limit
  - login: 10 failed attempts per 15 minutes per IP + username
  - public forms: 10 per hour per IP
  - newsletter: 5 per hour per IP
- Public forms use a honeypot field and 24-hour fingerprint de-duplication.
- Uploads accept JPEG/PNG/WebP only, enforce a size cap, are decoded and re-encoded by Sharp (which strips EXIF), and use random file keys.
- CSV exports neutralise spreadsheet formula injection.
- An audit log records logins, CRUD actions, attendance corrections and fee actions.

## API conventions

- Base path `/api`. Success responses look like `{ success: true, data, meta? }`, and errors like `{ success: false, error: { code, message, details? } }`.
- Lists accept `page`, `limit` (max 100), `sort` (`field` or `-field`, allow-listed) and `q`, plus module filters. `format=csv` exports where supported.
- Route groups:
  - `auth`, `users`, `students`, `coaches`, `batches`, `attendance`, `fees`, `payments`
  - `training`, `performance`, `matches`, `tournaments`, `events`
  - `gallery`, `gallery/categories`, `programs`, `coach-profiles`, `facilities`, `testimonials`
  - `enquiries`, `announcements`, `notifications`, `reports`, `admin`, `settings`, `uploads`, `newsletter`, `public`
- Health check: `GET /api/health` returns 200 when the DB is connected and 503 otherwise.

## Frontend structure

- `components/ui`: design-system primitives (Button, Field, Modal with focus trap, DataTable with sort/pagination/skeletons, Feedback states, Tabs, Pagination).
- `components/portal`:
  - `ContentManager` + `FormBuilder` power every CMS screen from field configs
  - `Charts` wraps Recharts with the validated palette, a table view and empty states
- `hooks/useApi`: TanStack Query wrappers. Cached queries avoid duplicate requests; mutations invalidate by URL prefix and show toasts. `useListParams` keeps filters in the URL.
- Routes are lazy-loaded. Chart and portal code never loads on public pages.
