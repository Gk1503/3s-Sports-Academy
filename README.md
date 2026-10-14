# 3S Sports Cricket Academy

A full-stack MERN platform for 3S Sports Cricket Academy. It has two parts that share one API and database:

- **Public website**: home, about, programs, coaches, facilities, gallery, matches & events, contact, and registration/enquiry forms. Content is managed from the portal.
- **Academy management portal**: role-based access for Admin, Senior Coach, Coach and Athlete. It covers students, coaches, batches, attendance, fees, training, performance tracking, matches and tournaments, gallery/CMS, enquiries, announcements, notifications and reports.

This is a rebuild of https://3s-sports.vercel.app/. The original source code was lost. Its text content, logo, coach photos and ~80 academy photos were recovered from the deployed bundle and are used here as seed content (see [Content provenance](#content-provenance)).

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, TanStack Query, Axios, React Hook Form + Zod, Recharts, Lucide icons, Sonner toasts. Plain CSS with design tokens (CSS variables); animations are CSS + IntersectionObserver (no animation library). Self-hosted fonts via Fontsource (Barlow Condensed, Inter, Poppins). |
| Backend | Node 22, Express 5, Mongoose 9 (MongoDB 6+), Zod validation, JWT in an httpOnly cookie, bcrypt (bcryptjs), Helmet, CORS allow-list, express-rate-limit, Multer + Sharp for image uploads, optional Nodemailer. |
| Tests | Backend: Node test runner + Supertest against a real MongoDB test database. Browser: `frontend/e2e/` (node:test + playwright-core driving Chrome) covering the public site and every portal role. |

## Repository layout

```
3S-Sports-Academy/
├── backend/
│   ├── config/          env validation (zod), MongoDB connection
│   ├── controllers/     request handlers per module (+ generic CMS CRUD factory)
│   ├── middleware/      auth/RBAC, CSRF header guard, validation, rate limits, uploads, errors
│   ├── models/          Mongoose schemas (see docs/ARCHITECTURE.md)
│   ├── routes/          route groups mounted under /api
│   ├── services/        access scoping, audit log, notifications, fees, batches, storage, mail
│   ├── validators/      zod request schemas
│   ├── scripts/         seed (content + optional demo data), create-admin, sync-indexes
│   ├── tests/           integration tests (auth, permissions, attendance, fees, public data)
│   ├── app.js           express app factory
│   └── server.js        bootstrap + graceful shutdown
├── frontend/
│   ├── public/media/    optimised original academy photos, logo, coach portraits
│   └── src/
│       ├── components/  ui/ (design system), public/ (website), portal/ (shell, charts, CMS)
│       ├── features/    portal modules: students, coaches, batches, attendance, fees, training,
│       │                performance, matches, gallery, enquiries, content, communication, reports, users
│       ├── pages/       public/ and auth/ pages
│       ├── layouts/     PublicLayout, PortalLayout
│       ├── context/ hooks/ services/ utils/ styles/
│       └── App.jsx      routes (lazy-loaded) with role guards
├── docs/                ARCHITECTURE.md, DEPLOYMENT.md
└── render.yaml          Render blueprint for the API
```

## Quick start (local)

Requirements: Node 20+ (22 recommended) and MongoDB 6+ running locally (or a MongoDB Atlas URI).

```bash
npm run install:all

# Backend env
cp backend/.env.example backend/.env
# then set JWT_SECRET (generate: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
# and MONGODB_URI if not using mongodb://127.0.0.1:27017/3s_sports_academy

# Frontend env (defaults work for local dev)
cp frontend/.env.example frontend/.env

# Seed website content recovered from the original site
npm run seed
# …or include clearly-labelled demo academy data (students, batches, fees, attendance…)
npm run seed:demo

# Create the first administrator (prompts, or use ADMIN_* env vars)
npm run create-admin

# Run (two terminals)
npm run dev:api      # http://localhost:5000
npm run dev:web      # http://localhost:5173  (proxies /api and /uploads to the API)
```

Sign in at http://localhost:5173/login.

### Demo accounts (only after `npm run seed:demo`)

All demo accounts use the password `DemoPass123`. Every demo record is named "Demo …".

| Username | Role |
|---|---|
| `demo.admin` | Administrator |
| `demo.senior` | Senior Coach (supervises demo.coach) |
| `demo.coach` | Coach |
| `demo.athlete` | Athlete (linked to "Demo Student 01") |

The demo seed refuses to run when `NODE_ENV=production`. Never use demo accounts on a live database.

## Scripts

| Command | What it does |
|---|---|
| `npm run seed` | Inserts recovered website content (settings, programs, coach profiles, testimonials, facilities, gallery, performance metrics). Idempotent. |
| `npm run seed:demo` | Same, plus demo academy data for development. |
| `npm run create-admin` | Creates the first admin. Refuses if one exists (use `--force` to add another). Without `ADMIN_PASSWORD` it generates a temporary password that must be changed at first login. |
| `npm --prefix backend run sync-indexes` | Creates or updates MongoDB indexes. Run after every deploy, because production disables auto-indexing. |
| `npm test` | Backend integration tests. Needs MongoDB and uses the `…_test` database from `backend/.env.test`. |
| `npm --prefix frontend run test:e2e` | Browser workflow tests. Needs the demo seed, a running API and `vite preview`; see [frontend/e2e/README.md](frontend/e2e/README.md). |
| `npm run lint` | ESLint for backend and frontend. |
| `npm run build` | Production build of the frontend. |

## Roles and permissions

Permissions are enforced by the API: middleware checks the role, and services check resource scope. The UI also hides what a role can't use, but that is only for convenience.

| Capability | Admin | Senior Coach | Coach | Athlete |
|---|---|---|---|---|
| Students | all, create/edit | in own + supervised coaches' batches | in own batches | own profile only |
| Address & internal notes | ✓ | – | – | own (no internal notes) |
| Batches | full | edit schedule/location of batches in scope; manage rosters | view own | own batches on dashboard |
| Attendance | any date, corrections | any date, corrections | today and the previous 3 days; corrections need a reason | own history |
| Fees, payments, receipts | full | – | – | own records and receipts |
| Training sessions | all | in scope | own batches | own batches (no coach notes) |
| Performance records | all | in scope, edit any | in scope, edit own | own |
| Matches | full | create/edit | view | matches they're selected for (no internal notes) |
| Reports | all | scoped (no fee report) | – | – |
| CMS, gallery, enquiries, users, settings | ✓ | – | – | – |

Guests (not signed in) can browse the website and submit enquiries, registrations and newsletter sign-ups.

## What is implemented

**Public website**
- Cinematic homepage: full-screen hero video (a montage built from the academy's own photos; desktop and mobile cuts, poster-first loading, pause control, reduced-motion and data-saver fallbacks), editorial sections, program tiles, a real-training mosaic, the head coach's message, a framed mindset-session video, a bento gallery, facilities, join and contact bands.
- Eight original ink-style cricket illustrations (`frontend/src/assets/illustrations/`, generated by `frontend/scripts/illustrations/generate.py`) that draw themselves in on scroll.
- All pages responsive from 320px to 1920px and driven by the CMS. Per-page SEO metadata, Open Graph image, `robots.txt`, `sitemap.xml` and verified-facts-only structured data; the portal and login are `noindex`.
- Gallery with category filters, lazy loading and a keyboard/swipe lightbox.
- Forms are validated on both client and server and saved to MongoDB, with a honeypot, rate limiting and 24-hour duplicate detection.
- Newsletter sign-up.

**Auth**
- httpOnly cookie JWT.
- CSRF protection via a required header plus a strict CORS allow-list.
- Login rate limiting.
- Token revocation on logout-all, password change, role change and deactivation.
- Forced password change for temporary passwords.

**Students and coaches**
- Students: create/edit, filters, CSV export, batch assignment, optional login creation, and convert-from-enquiry.
- Profile tabs: overview, attendance, fees, training, performance, matches.
- Coaches: accounts, specializations, supervisor, availability, linked public profile, activity stats.

**Batches and attendance**
- Batches: schedule, capacity enforcement, coach double-booking prevention, roster management, schedule-change notifications.
- Attendance: sheet per batch/date/session with Present/Late/Absent/Excused and bulk actions.
- Saving asks for confirmation. The database prevents duplicate records, and corrections keep a history and an audit-log entry.
- History, percentages and CSV export.

**Fees**
- Plans, and bulk assignment (also by batch) with per-period duplicate protection.
- Offline payment recording, protected against double entry by a reservation, an idempotency key and a unique reference.
- Partial payments, refunds and reversals as auditable ledger entries.
- Overdue detection, printable receipts, reminders, CSV exports.

**Training and performance**
- Sessions with objectives, drills and private coach notes.
- Configurable metrics, records with derived strike rate, economy and catch %, and progress charts built from recorded data only.

**Matches, notifications and reports**
- Matches and tournaments: squads, captain, results, private internal notes, and separate publish flags for fixture and result.
- Notifications: bell with unread count, notification list, mark read. Announcements target roles and batches, with an optional public strip on the website.
- Reports: enrollment, attendance, fees/outstanding, coach activity, batch utilization, performance, match participation. Each has charts with a table view, a print layout and CSV export.

**CMS**
- Website text, hero, mentor, contact/map, social links, verified statistics and training levels.
- Homepage hero video sources (desktop, mobile and poster URLs) so real footage can replace the photo montage.
- Programs, coach profiles, facilities, testimonials (reorder, publish, and a required **permission-confirmed** flag before anything is shown publicly), gallery (upload, caption, recategorise, reorder, publish), events, and a subscriber list.
- Image uploads are validated, resized and converted to WebP behind a storage abstraction. Files are never stored in MongoDB.

**Audit log**: logins, CRUD actions, attendance corrections and fee operations.

## Known limitations / not yet implemented

- **Online payments are not integrated.** Staff record payments after money is received. Before adding a gateway such as Razorpay, it needs server-side signature verification and webhooks; it was deliberately not faked.
- **Email** is optional. If SMTP is configured, new enquiries notify `ENQUIRY_NOTIFY_EMAIL`. In-app notifications work without SMTP.
- **No self-service password reset by email.** Admins reset passwords from User Management, which issues a temporary password.
- **Only a local-disk storage driver ships.** On hosts without a persistent disk, add an S3/Cloudinary driver in `backend/services/storage/` (the interface is two functions).
- **Fee reminders are sent manually** ("Send reminders" on the Fees page). There is no scheduler yet.
- Newsletter sign-ups are collected; sending campaigns is out of scope.
- **No genuine cricket-action video exists** in the recovered media, so the hero uses a montage of the academy's own photos. Film real sessions (or obtain licensed footage) and set it in Settings → Homepage hero video.
- **Mobile performance:** Lighthouse mobile scores about 81–83 (desktop 99) because the site is a client-rendered SPA; FCP on throttled 4G is ~3 s. Prerendering the public pages (static HTML at build time) is the next step if this matters.

## Content provenance

- **Recovered from the original site** (`backend/scripts/seed-data/`):
  - mentor message, about/vision/mission text, the four programs' short descriptions
  - training-level text, three testimonials, coach names and experience (10+ / 4+ years)
  - phone, email, social URLs, and the map location (Jhansi Ki Rani Maidan)
  - the logo and all photos
- **Written for this rebuild:** the homepage headline and supporting line from the brief, section headings, program objectives and skill lists, facility descriptions and photo captions. They describe the academy's own photos and coaching areas, and should be reviewed by the academy (all editable in Settings).
- **Not invented:**
  - academy statistics (the section stays hidden until an admin enters verified numbers)
  - coach qualifications, prices, timings and age eligibility (beyond the original training-level text)
  - any additional testimonials (the three recovered ones are hidden until an admin confirms permission to publish)
- The YouTube URL in the original site ends with a dot (`@3S_Sports_Academy.`). It is kept as recovered; please verify it.

## Further reading

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): data model, relationships, API conventions, security design
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): MongoDB Atlas, API hosting, Vercel, cookies/CORS, backups, go-live checklist
- [docs/MEDIA_INVENTORY.md](docs/MEDIA_INVENTORY.md): every media file, its size, dimensions and where it is used
- [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md): security findings by severity and what was fixed
