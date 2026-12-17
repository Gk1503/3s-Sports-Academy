# 3S Sports Cricket Academy

The public website for 3S Sports Cricket Academy: home, about, facilities, gallery and contact pages. A small read-only API serves the site's content from MongoDB. There is no login or admin panel; the contact form opens the visitor's email app with the message pre-filled, so nothing is stored.

This is a rebuild of https://3s-sports.vercel.app/. The original source code was lost. Its text content, logo, coach photos and ~80 academy photos were recovered from the deployed bundle and are used here as seed content (see [Content provenance](#content-provenance)).

> An academy management portal (logins, students, batches, attendance, fees, admin CMS) and the enquiry/registration forms were removed in October 2026. They can be restored from git history if needed.

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, TanStack Query, Axios, Lucide icons. Plain CSS with design tokens (CSS variables in `styles/tokens.css`) in the 3S Sports black, neon lime (`#ccff00`) and white identity; animations are CSS + IntersectionObserver (no animation library). Self-hosted fonts via Fontsource (Barlow Condensed, Inter, Poppins). |
| Backend | Node 22, Express 5, Mongoose 9 (MongoDB 6+), Zod (env validation), Helmet, CORS allow-list (GET only), express-rate-limit. |
| Tests | Backend: Node test runner + Supertest against a real MongoDB test database. Browser: `frontend/e2e/` (node:test + playwright-core driving Chrome). |

## Repository layout

```
3S-Sports-Academy/
├── backend/
│   ├── config/          env validation (zod), MongoDB connection
│   ├── controllers/     public.controller.js — read-only content handlers
│   ├── middleware/      rate limit, errors
│   ├── models/          Mongoose content schemas (settings, programs, coaches, facilities, testimonials, gallery)
│   ├── routes/          public.routes.js, mounted under /api
│   ├── scripts/         seed (website content), sync-indexes
│   ├── tests/           API tests
│   ├── app.js           express app factory
│   ├── server.js        bootstrap + graceful shutdown
│   └── Dockerfile       container image for the API
├── frontend/
│   ├── public/media/    optimised original academy photos, logo, coach portraits, videos
│   ├── e2e/             browser tests
│   ├── scripts/         illustrations/generate.py — draws the SVG cricket illustrations
│   ├── vercel.json      Vercel build, SPA rewrites, cache and security headers
│   └── src/
│       ├── assets/      illustrations/ (generated SVGs)
│       ├── components/  ui/ (buttons, loading/error states), public/ (website sections)
│       ├── pages/public/ home, about, facilities, gallery, contact, legal, 404
│       ├── layouts/     PublicLayout
│       ├── hooks/ services/ utils/ styles/
│       └── App.jsx      routes (lazy-loaded) + redirects for removed pages
├── docs/
└── render.yaml          Render blueprint for the API
```

## Quick start (local)

Requirements: Node 20+ (22 recommended) and MongoDB 6+ running locally (or a MongoDB Atlas URI).

```bash
npm run install:all

# Backend env (set MONGODB_URI if not using mongodb://127.0.0.1:27017/3s_sports_academy)
cp backend/.env.example backend/.env

# Frontend env (defaults work for local dev)
cp frontend/.env.example frontend/.env

# Seed the website content recovered from the original site
npm run seed

# Run (two terminals)
npm run dev:api      # http://localhost:5600
npm run dev:web      # http://localhost:5173  (proxies /api and /uploads to the API)
```

## Environment variables

**Backend** (`backend/.env`, validated at startup by `config/env.js`):

| Variable | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/3s_sports_academy` | Database connection |
| `PORT` | `5600` | API port |
| `CLIENT_ORIGINS` | `http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `TRUST_PROXY` | `0` | Number of proxies in front of the app (`1` on Render); needed for correct rate limiting |
| `UPLOAD_DIR` / `PUBLIC_UPLOAD_BASE_URL` | `uploads` / `/uploads` | Where locally stored images live and the URL they are served from |
| `RATE_LIMIT_API` | `1000` | Requests per IP per 15 minutes |
| `LOG_LEVEL` | `info` | Logging level |

**Frontend** (`frontend/.env`):

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | API base URL; keep `/api` when the host proxies it, otherwise the full backend URL |
| `VITE_DEV_API_PROXY` | `http://localhost:5600` | Dev only: where Vite proxies `/api` and `/uploads` |
| `VITE_SITE_URL` | current origin | Site origin for canonical URLs and social sharing |

## API

All endpoints are `GET` and need no authentication.

| Endpoint | Returns |
|---|---|
| `/api/health` | API and database status |
| `/api/public/home` | Site settings, programs, coaches, testimonials, facilities and the first 8 gallery photos |
| `/api/gallery/public` | Published gallery items with their category |
| `/api/gallery/categories/public` | Gallery categories |
| `/api/testimonials/public` | Testimonials with confirmed consent |
| `/uploads/…` | Images stored in `UPLOAD_DIR` |

## Editing content

With no admin panel, site content lives in MongoDB and is changed directly in the database (for example with MongoDB Compass, Atlas's Data Explorer or `mongosh`):

- **Text, contact details, social links, hero, mentor, stats, training levels:** the single `sitesettings` document (`_id: "site"`).
- **Programs, coach profiles, facilities, gallery:** the `programs`, `coachpublicprofiles`, `facilities`, `galleryitems` and `gallerycategories` collections. Set `isPublished: false` to hide an item and `order` to sort.
- **Testimonials:** stay hidden until `consentConfirmed` is set to `true`, which should only be done once the player or parent has given permission.
- **Homepage hero video:** set `hero.video.desktopUrl` (and optionally `mobileUrl`, `posterUrl`) in the settings document; when empty, the photo slideshow is shown.

`npm run seed` only inserts content that is missing, so it never overwrites your edits.

## Scripts

| Command | What it does |
|---|---|
| `npm run seed` | Inserts recovered website content (settings, programs, coach profiles, testimonials, facilities, gallery). Idempotent. |
| `npm --prefix backend run sync-indexes` | Creates or updates MongoDB indexes. Run after every deploy, because production disables auto-indexing. |
| `npm test` | Backend API tests. Needs MongoDB and uses the `…_test` database from `backend/.env.test`. |
| `npm --prefix frontend run test:e2e` | Browser tests. Needs a seeded database, a running API and the frontend; see [frontend/e2e/README.md](frontend/e2e/README.md). |
| `npm run lint` | ESLint for backend and frontend. |
| `npm run build` | Production build of the frontend. |

## Deployment

- **API:** Render, using the blueprint in [render.yaml](render.yaml) (Node 22, a 5 GB disk for `UPLOAD_DIR`, `sync-indexes` run on every start). Set `MONGODB_URI` and `CLIENT_ORIGINS` in the Render dashboard. [backend/Dockerfile](backend/Dockerfile) can be used for any other container host.
- **Frontend:** Vercel, with `frontend/` as the project root. [frontend/vercel.json](frontend/vercel.json) handles the build, rewrites client routes to `index.html`, and sets cache and security headers. Set `VITE_API_URL` to the API's URL, or proxy `/api` and `/uploads` to it.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full steps.

## What is implemented

- Cinematic homepage: hero photo slideshow (or a video when one is set in the settings), editorial sections, program tiles, a real-training mosaic, the coaching team, a framed mindset-session video, facilities and testimonials.
- A self-drawing pencil intro on the first homepage load (skippable; off for reduced-motion users).
- About (intro, approach, head coach's message, training levels, why choose us), Facilities (facility grid and map), Gallery (category filters, lazy loading, keyboard/swipe lightbox) and Contact (contact details, a message form and the map).
- Contact form: validated in the browser; sending opens the visitor's email app addressed to the academy's contact email (from the settings) with the subject and message filled in. No backend is involved.
- All pages responsive from 320px to 1920px. Per-page SEO metadata, Open Graph image, `robots.txt`, `sitemap.xml` and verified-facts-only structured data.
- Old addresses (`/programs`, `/coaches`, `/matches-events`, `/join`, `/login`, `/portal/…`) redirect to the matching page instead of a 404.

## Known limitations

- **Content is edited in the database**, not in the browser (see [Editing content](#editing-content)).
- **Only local-disk image storage.** On hosts without a persistent disk, serve images from `frontend/public/media/` or a CDN and reference them by URL.
- **No genuine cricket-action video exists** in the recovered media. `public/media/video/hero-*.mp4` is a montage made from the academy's photos and is not set as the hero video by the seed. Film real sessions (or obtain licensed footage) and set it as the hero video.
- **Generated illustrations are not shown yet.** The SVGs in `src/assets/illustrations/` (and their styles in `home.css`) are not used by any component.
- **Mobile performance:** the site is a client-rendered SPA; prerendering the public pages (static HTML at build time) is the next step if load time on slow networks matters.

## Content provenance

- **Recovered from the original site** (`backend/scripts/seed-data/`):
  - mentor message, about/vision/mission text, the four programs' short descriptions
  - training-level text, three testimonials, coach names and experience (10+ / 4+ years)
  - phone, email, social URLs, and the map location (Jhansi Ki Rani Maidan)
  - the logo and all photos
- **Written for this rebuild:** the homepage headline and supporting line from the brief, section headings, program objectives and skill lists, facility descriptions and photo captions. They describe the academy's own photos and coaching areas, and should be reviewed by the academy.
- **Not invented:**
  - academy statistics (the section stays hidden until verified numbers are entered)
  - coach qualifications, prices, timings and age eligibility (beyond the original training-level text)
  - any additional testimonials (the three recovered ones are hidden until consent to publish is confirmed)
- The YouTube URL in the original site ends with a dot (`@3S_Sports_Academy.`). It is kept as recovered; please verify it.

## Further reading

- [docs/MEDIA_INVENTORY.md](docs/MEDIA_INVENTORY.md): every media file, its size, dimensions and where it is used
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md), [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md): written for the earlier version with the portal; parts about logins, cookies, roles and forms no longer apply.
