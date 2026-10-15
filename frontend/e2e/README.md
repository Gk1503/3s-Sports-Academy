# Browser workflow tests

Real-browser tests for the public website, driven by `playwright-core` and an installed Chrome.

## Prerequisites

```bash
# 1. Local MongoDB with the website content (development database only)
npm --prefix ../backend run seed

# 2. API with a higher rate limit (counters are in-memory; the default of 1000 requests/15 min is for production).
#    Every browser test shares one IP, so several runs in a row could otherwise hit the limit and time out.
RATE_LIMIT_API=100000 npm --prefix ../backend run dev

# 3. Production build of the frontend, served on port 4173
npm run build && npx vite preview --port 4173
```

## Run

```bash
npm run test:e2e
```

Environment variables: `BASE_URL` (default `http://localhost:4173`), `CHROME_PATH` (defaults to Google Chrome on macOS,
otherwise the `chrome` channel).

The tests only read data; they never write to the database.
