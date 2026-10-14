# Browser workflow tests

Real-browser tests for the public website and the portal, driven by `playwright-core` and an installed Chrome.

## Prerequisites

```bash
# 1. Local MongoDB with demo data (development database only)
npm --prefix ../backend run seed -- --demo

# 2. API with a higher public-form rate limit (counters are in-memory; the default of 10/hour is for production)
RATE_LIMIT_PUBLIC_FORMS=1000 npm --prefix ../backend run dev

# 3. Production build of the frontend, served on port 4173
npm run build && npx vite preview --port 4173
```

## Run

```bash
npm run test:e2e
```

Environment variables: `BASE_URL` (default `http://localhost:4173`), `CHROME_PATH` (defaults to Google Chrome on macOS,
otherwise the `chrome` channel), `DEMO_PASSWORD` (default `DemoPass123`).

The tests create records in the development database (enquiries, a student, a fee, a payment). The gallery upload
test deletes the image it uploads. Never point these tests at production.
