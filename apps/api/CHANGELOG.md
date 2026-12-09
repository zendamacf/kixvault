# @kixvault/api

## 1.2.0

### Minor Changes

- 1a97066: Track market prices for grails. A size can optionally be selected, which becomes the default size when the grail moves to the collection. A grail without a size set shows the price range across all sizes, with its history on the edit page.
- a17f4ef: Set your own market value for a pair. It is used only when StockX has no price for the pair, is labeled "Manual" on cards and in the table, and counts toward the collection's market value and gain/loss, with a note in the collection summary saying how many pairs use your own value. Analytics, price history and monthly summaries still use StockX prices only.
- 4006417: Add a size donut chart to the analytics page.
- bdc2136: Market prices now follow a pair's or grail's size system. A women's 8 on a unisex release is priced from StockX's "8W" and a youth 5 from "5Y", instead of the men's size with the same number, and both get price history. Pairs, grails and price history of women's-only releases move to women's sizes, so they keep their prices. Price ranges stay on a release's main sizes: men's for unisex releases, women's for women's-only ones.
- 59aa2f0: Mark a pair or grail's size as men's, women's or youth. Women's and youth sizes show as "8W" and "5Y" in the collection, wear and history lists, and in full on the pair's page. Adding a women's-only release from StockX pre-selects women's sizes, and moving a grail to the collection keeps its size system. Existing pairs and grails stay men's until you change them.

### Patch Changes

- deb1712: Fix missing market prices for women's-only releases. StockX lists their sizes as "13W", which never matched a pair's size of 13; they now match, and these releases also get price ranges and history.

## 1.1.0

### Minor Changes

- 13b7a00: Add monthly summaries of your collection. Past months are added for existing users on the first run.
- b33620d: Add an in-app notification feed. New users get a welcome notification. A daily job deletes notifications older than 3 months.
- 246556e: Add wear reminders for unworn pairs or pairs you haven't worn in a while. You can turn reminders off or change the number of days before a reminder is sent on the Settings page.

### Patch Changes

- 5f4e588: Updated dependencies:
  - @sentry/bun from 11.2.0 to 11.10.0
  - @sentry/hono from 11.2.0 to 11.10.0
  - croner from 10.0.1 to 11.0.0
  - drizzle-orm from 0.45.3 to 0.45.4
  - hono from 4.13.13 to 4.13.16
  - i18next from 26.4.2 to 26.6.0
  - @sentry/cli from 3.8.0 to 3.8.2
  - @types/bun from 1.4.2 to 1.4.4
  - postgres from 3.4.9 to 4.0.0

## 1.0.0

### Major Changes

- aebef39: Add one `jobs` container that runs the scheduler and the image worker. Use the `apps/api/dist/jobs/run-jobs.js` entrypoint.
  
  Breaking: the `run-scheduler.js` and `run-image-worker.js` entrypoints are removed. Replace the `scheduler` and `image-worker` services with one `jobs` service. See `docs/deployment.md`.

## 0.6.0

### Minor Changes

- 3500aba: Add `GET /api/sneakers/export` to download the collection as a CSV file.
- d0effbe: Add a per-user display currency setting and a daily Open Exchange Rates refresh.
- 5b10426: Sort the collection by number of wears (most or least worn).

### Patch Changes

- Updated dependencies [3500aba]
- Updated dependencies [d0effbe]
- Updated dependencies [d0effbe]
- Updated dependencies [5b10426]
  - @kixvault/shared@0.4.0
  - @kixvault/db@0.5.0

## 0.5.0

### Minor Changes

- 707b41e: Add cost per wear to sneakers and analytics.
- f1ccdeb: Add `POST /api/sneakers/:id/retire` and `POST /api/sneakers/:id/restore`. The sneaker list returns active pairs by default. Use `status=retired` or `status=all` to see retired pairs. Retired pairs cannot get new wears. They are not in the collection summary or the analytics counts. The collection value chart stops counting a pair after its departure date. Analytics now show the realized gain or loss of sold pairs.

### Patch Changes

- 02e6eb9: Make the API Docker image smaller. Use the Alpine base image. Install only production dependencies. Run migrations with a script instead of drizzle-kit.
- Updated dependencies [707b41e]
- Updated dependencies [f1ccdeb]
- Updated dependencies [f1ccdeb]
- Updated dependencies [02e6eb9]
  - @kixvault/shared@0.3.0
  - @kixvault/db@0.4.0

## 0.4.0

### Minor Changes

- 8e25f62: Add a `/health` endpoint for monitoring. It returns status 200 and the text "ok".

## 0.3.0

### Minor Changes

- 4f604f2: Add wear tracking. Log a wear from the Log wear button, the sneaker page, or the Wears calendar. The first wear of a deadstock pair changes its condition to lightly worn. After 15 and 40 wears, the sneaker page suggests the next condition.
- c6ef047: Add an Analytics page with charts for your collection's market value over time, wears per month, your most-worn pairs, and breakdowns by brand and condition.
- dc82772: Add email verification for new signups. When a Resend API key is set, new accounts must confirm their email before they can sign in. Without a key, emails are logged to the console and signups work as before.
- a5613cf: Add password recovery. Verified accounts can request a single-use, one-hour reset link by email. Requests are rate limited to reduce chances of abuse, and a successful reset signs out every existing session.
- 121b583: Move all user-facing web copy and email content into translation files. Currently only US English is supported.

### Patch Changes

- fed37c5: Redact configured secrets (database/Redis URLs and passwords, Resend and KicksDB keys) from console output and Sentry events and breadcrumbs.

## 0.2.1

### Patch Changes

- d3acb10: Updated @biomejs/biome from 2.5.10 to 2.5.11, @hono/zod-validator from 0.9.0 to 0.9.1, @sentry/bun from 10.71.0 to 10.73.0, @sentry/hono from 10.71.0 to 10.73.0, @sentry/cli from 3.6.2 to 3.7.0, @sentry/react from 10.71.0 to 10.73.0, @tanstack/react-query from 5.102.6 to 5.102.8, lucide-react from 1.34.0 to 1.39.0, react-hook-form from 7.86.0 to 7.87.0, shadcn from 4.19.0 to 4.20.1, zod from 4.4.3 to 4.5.4, @happy-dom/global-registrator from 20.11.8 to 20.13.2, @testing-library/react from 16.3.2 to 16.3.3, @vitejs/plugin-react from 6.1.0 to 6.1.1 (version-update:semver-minor).
- 520967b: Updated @biomejs/biome from 2.5.11 to 2.5.12, @changesets/cli from 3.0.1 to 3.0.2, @sentry/bun from 10.73.0 to 10.74.0, @sentry/hono from 10.73.0 to 10.74.0, hono from 4.13.5 to 4.13.7, @types/bun from 1.4.0 to 1.4.2, @sentry/react from 10.73.0 to 10.74.0, @tanstack/react-router from 1.170.32 to 1.170.34, lucide-react from 1.39.0 to 1.43.0, react from 19.2.8 to 19.3.0, @types/react from 19.2.18 to 19.3.0, react-dom from 19.2.8 to 19.3.0, @types/react-dom from 19.2.5 to 19.3.0, shadcn from 4.20.1 to 4.21.0, zod from 4.5.4 to 4.6.1, @happy-dom/global-registrator from 20.13.2 to 20.14.3, @tanstack/router-cli from 1.167.33 to 1.167.35, @tanstack/router-plugin from 1.168.35 to 1.168.37, @types/react from 19.2.18 to 19.3.0, @types/react-dom from 19.2.5 to 19.3.0 (version-update:semver-minor).
- e3da34e: Updated @sentry/bun from 10.75.0 to 11.0.0, @sentry/hono from 10.75.0 to 11.0.0, drizzle-orm from 0.45.2 to 0.45.3, @sentry/react from 10.75.0 to 11.0.0, @tanstack/react-query from 5.103.1 to 5.103.2, @tanstack/react-router from 1.170.38 to 1.170.39, lucide-react from 1.46.0 to 1.48.0, drizzle-kit from 0.31.10 to 0.31.11 (version-update:semver-major).
- 7b8fd26: Updated @biomejs/biome from 2.5.14 to 2.5.15, @sentry/bun from 11.0.0 to 11.1.0, @sentry/hono from 11.0.0 to 11.1.0, sharp from 0.35.4 to 0.35.5, @sentry/react from 11.0.0 to 11.1.0, @tanstack/react-query from 5.103.2 to 5.104.0, @tanstack/react-router from 1.170.39 to 1.170.41, lucide-react from 1.48.0 to 1.49.0, react-hook-form from 7.88.0 to 7.89.0, @tanstack/router-cli from 1.167.38 to 1.167.40, @tanstack/router-plugin from 1.168.40 to 1.168.42, vite from 8.3.0 to 8.3.1 (version-update:semver-minor).
- 534cb52: Updated @biomejs/biome from 2.5.12 to 2.5.14, @changesets/cli from 3.0.2 to 3.0.3, @sentry/bun from 10.74.0 to 10.75.0, @sentry/hono from 10.74.0 to 10.75.0, @sentry/cli from 3.7.0 to 3.8.0, @sentry/react from 10.74.0 to 10.75.0, @tanstack/react-query from 5.102.8 to 5.103.1, @tanstack/react-router from 1.170.34 to 1.170.38, lucide-react from 1.43.0 to 1.46.0, react-hook-form from 7.87.0 to 7.88.0, tailwind-merge from 3.6.0 to 3.7.0, @happy-dom/global-registrator from 20.14.3 to 20.14.5, @tanstack/router-cli from 1.167.35 to 1.167.38, @tanstack/router-plugin from 1.168.37 to 1.168.40, vite from 8.2.2 to 8.3.0 (version-update:semver-minor).
- 7c842d5: Updated @sentry/bun from 11.1.0 to 11.2.0, @sentry/hono from 11.1.0 to 11.2.0, @sentry/react from 11.1.0 to 11.2.0, shadcn from 4.21.0 to 4.21.1, vite from 8.3.1 to 8.3.2 (version-update:semver-minor).
- Updated dependencies [d3acb10]
- Updated dependencies [520967b]
- Updated dependencies [e3da34e]
  - @kixvault/shared@0.1.3
  - @kixvault/db@0.2.1

## 0.2.0

### Minor Changes

- 10c90e4: Save sneakers you want but do not own yet in **Grails**, separate from your vault. Add from StockX search or manual entry, edit priorities, and move a pair into your collection when you finally cop it.
- 30517e5: You can review recent sign-ins and collection changes from **Activity** in your profile menu. History is kept for about 90 days.

### Patch Changes

- 748dbc8: Add global per-IP API rate limiting, Redis-backed shared counters when `REDIS_URL` is set, and stricter limits on auth endpoints. Closes #95.
- c9eb8f8: Require a valid session and sneaker ownership before serving primary or 360° image routes. Closes #94.
- 506c09a: Updated @biomejs/biome from 2.5.9 to 2.5.10, @sentry/bun from 10.70.0 to 10.71.0, @sentry/hono from 10.70.0 to 10.71.0, hono from 4.13.3 to 4.13.5, sharp from 0.35.3 to 0.35.4, @types/bun from 1.3.14 to 1.4.0, @sentry/react from 10.70.0 to 10.71.0, @tanstack/react-query from 5.101.4 to 5.102.6, @tanstack/react-router from 1.170.31 to 1.170.32, lucide-react from 1.33.0 to 1.34.0, react-hook-form from 7.85.0 to 7.86.0, shadcn from 4.18.0 to 4.19.0, @happy-dom/global-registrator from 20.11.6 to 20.11.8, @tanstack/router-cli from 1.167.32 to 1.167.33, @tanstack/router-plugin from 1.168.34 to 1.168.35, @types/react-dom from 19.2.4 to 19.2.5 (version-update:semver-minor).
- c742b1d: Updated @biomejs/biome from 2.5.8 to 2.5.9, @changesets/cli from 3.0.0 to 3.0.1, hono from 4.13.1 to 4.13.3, @hookform/resolvers from 5.7.1 to 5.9.1, @tanstack/react-router from 1.170.27 to 1.170.31, lucide-react from 1.31.0 to 1.33.0, shadcn from 4.17.0 to 4.18.0, @happy-dom/global-registrator from 20.11.2 to 20.11.6, @tanstack/router-cli from 1.167.28 to 1.167.32, @tanstack/router-plugin from 1.168.30 to 1.168.34, @vitejs/plugin-react from 6.0.5 to 6.1.0, vite from 8.2.1 to 8.2.2 (version-update:semver-minor).
- 6f8a9ca: Automatically remove pair from Grails when added to your Collection.
- Updated dependencies [506c09a]
- Updated dependencies [6f8a9ca]
- Updated dependencies [10c90e4]
- Updated dependencies [30517e5]
  - @kixvault/db@0.2.0
  - @kixvault/shared@0.1.2

## 0.1.2

### Patch Changes

- ebfefff: Updated @biomejs/biome from 2.5.4 to 2.5.5, @sentry/bun from 10.65.0 to 10.67.0, @sentry/hono from 10.65.0 to 10.67.0, hono from 4.12.30 to 4.12.31, @sentry/cli from 3.6.0 to 3.6.2, @fontsource-variable/geist from 5.2.9 to 5.3.0, @sentry/react from 10.65.0 to 10.67.0, @tanstack/react-query from 5.101.2 to 5.101.4, lucide-react from 1.24.0 to 1.25.0, radix-ui from 1.6.2 to 1.6.5, react from 19.2.7 to 19.2.8, react-dom from 19.2.7 to 19.2.8, react-hook-form from 7.81.0 to 7.82.0, shadcn from 4.13.0 to 4.14.0, @happy-dom/global-registrator from 20.10.6 to 20.11.1, @tailwindcss/vite from 4.3.2 to 4.3.3, @tanstack/router-cli from 1.167.19 to 1.167.21, @tanstack/router-plugin from 1.168.20 to 1.168.23, @vitejs/plugin-react from 6.0.3 to 6.0.4, tailwindcss from 4.3.2 to 4.3.3, vite from 8.1.4 to 8.1.5 (version-update:semver-minor).
- 4a84e74: Updated @biomejs/biome from 2.5.5 to 2.5.7, @sentry/bun from 10.67.0 to 10.69.0, @sentry/hono from 10.67.0 to 10.69.0, hono from 4.12.31 to 4.13.0, ioredis from 5.11.1 to 6.0.0, @hookform/resolvers from 5.4.0 to 5.7.1, @sentry/react from 10.67.0 to 10.69.0, @tanstack/react-router from 1.170.18 to 1.170.20, lucide-react from 1.25.0 to 1.28.0, radix-ui from 1.6.5 to 1.6.7, react-hook-form from 7.82.0 to 7.84.0, shadcn from 4.14.0 to 4.16.1, @tanstack/router-cli from 1.167.21 to 1.167.23, @tanstack/router-plugin from 1.168.23 to 1.168.25, @types/react from 19.2.17 to 19.2.18, @types/react-dom from 19.2.3 to 19.2.4, @vitejs/plugin-react from 6.0.4 to 6.0.5, vite from 8.1.5 to 8.2.0 (version-update:semver-major).
- 21324a9: Updated @biomejs/biome from 2.5.3 to 2.5.4, @changesets/cli from 2.31.0 to 2.31.1, @hono/zod-validator from 0.8.0 to 0.9.0, hono from 4.12.29 to 4.12.30, @tanstack/react-router from 1.170.17 to 1.170.18, lucide-react from 1.23.0 to 1.24.0, @tanstack/router-cli from 1.167.18 to 1.167.19, @tanstack/router-plugin from 1.168.19 to 1.168.20 (version-update:semver-minor).
- 47da7e8: Updated @biomejs/biome from 2.5.7 to 2.5.8, @changesets/cli from 2.31.1 to 3.0.0, @sentry/bun from 10.69.0 to 10.70.0, @sentry/hono from 10.69.0 to 10.70.0, hono from 4.13.0 to 4.13.1, @sentry/react from 10.69.0 to 10.70.0, @tanstack/react-router from 1.170.20 to 1.170.27, lucide-react from 1.28.0 to 1.31.0, react-hook-form from 7.84.0 to 7.85.0, shadcn from 4.16.1 to 4.17.0, sonner from 2.0.7 to 2.0.8, @happy-dom/global-registrator from 20.11.1 to 20.11.2, @tanstack/router-cli from 1.167.23 to 1.167.28, @tanstack/router-plugin from 1.168.25 to 1.168.30, vite from 8.2.0 to 8.2.1 (version-update:semver-major).

## 0.1.1

### Patch Changes

- 73a847f: Updated Redis to be required for deployment.
- 73a847f: Updated $0 pricing data to be treated as unavailable.
- 2dfcbc8: Remove remaining GOAT catalog support, including historic DB links and pricing data.
- Updated dependencies [2dfcbc8]
  - @kixvault/db@0.1.1
  - @kixvault/shared@0.1.1

## 0.1.0

### Minor Changes

- e2ddce9: Fetch sneaker images asynchronously after create/update, resize them with sharp, and store WebP files on the local image volume.
- c35d5f9: Add catalog market pricing foundation: product price cache, price storage on catalog sneaker creation, and enriched sneaker API responses.
- e8d5218: Add weekly pricing refresh scheduler: pricing refresh job, run tracking table, and dedicated Compose scheduler service.
- b497fc7: Add collection market value stats and per-sneaker price history from stored snapshots.
- 5cfb12d: Store catalog primary and gallery images when adding sneakers from StockX or GOAT, and add a backfill script for existing catalog-linked pairs.
- a3d34dc: Expose stored 360 gallery frames on sneaker API responses and via dedicated image routes.
- 4ab068a: Add an image storage backfill script and optional image worker service for processing pending sneaker image downloads.
- 37932c1: Add local sneaker image storage with a database schema, Docker volume support, and an image serve route that falls back to remote source URLs.
- cae80f0: Enforce a single primary image per sneaker (360 gallery frames remain separate), return `primaryImage` from the API instead of an `images` array, and serve stored primary images at `/api/images/:sneakerId`.
- 00d0a3a: Add a `sneaker_images` table and API support for storing multiple sneaker image URLs per pair.
- 0d58a95: Store StockX primary images as a one-to-one sneaker relationship and persist 360 gallery frames in a separate table for future animation support.

### Patch Changes

- d2b33aa: Preserve transparent backgrounds when fetching sneaker images by stripping StockX background CDN params, requesting imgix background removal, and retaining alpha during WebP conversion.
- 8fbfaad: Remove GOAT catalog search, product fetch, and pricing refresh paths while keeping existing GOAT-linked sneakers readable in the database.
- 8709445: Simplify catalog APIs and clients to StockX-only routes by removing marketplace parameters and GOAT CDN preconnect hints.
- 4f4deef: Updated market prices to display for all wear conditions.
- 9bb478a: Add lazy-loaded image carousels across the collection and sneaker views, and remove the deprecated sneaker `imageUrl` field from API responses.
- b572e5f: Fixed StockX fetching opaque URLs.
- Updated dependencies [c35d5f9]
- Updated dependencies [e8d5218]
- Updated dependencies [b497fc7]
- Updated dependencies [5cfb12d]
- Updated dependencies [37932c1]
- Updated dependencies [cae80f0]
- Updated dependencies [8fbfaad]
- Updated dependencies [8709445]
- Updated dependencies [00d0a3a]
- Updated dependencies [0d58a95]
  - @kixvault/db@0.1.0
  - @kixvault/shared@0.1.0

## 0.0.4

### Patch Changes

- 740e68f: Added plain-text API request logging with `X-Request-Id` propagation, authenticated user IDs, and `LOG_LEVEL` control.
- 76ea3f8: Delete API source map files from the production image after they are uploaded to Sentry.
- acb7c3a: Normalize catalog search cache keys and share cached result sets across different limits.
- c597b91: Cache catalog product fetches for 24 hours to reduce repeat KicksDB API calls.
- 839e39e: Add per-user rate limits on catalog search and from-catalog endpoints.
- fb804cc: Add optional Redis-backed shared cache for catalog search via `REDIS_URL`.
- 5116010: Reuse cached catalog search results when fetching a product before calling KicksDB.
- e852fac: Increase catalog search debounce to 2 seconds and require at least 3 characters before searching.
- 76ea3f8: Pass `SENTRY_AUTH_TOKEN` as a Docker BuildKit secret during image builds instead of a build arg.
- 6dd821b: Gate API Sentry initialization on production so local development does not report to Sentry.
- 02c04c0: Associate Sentry releases with the Git commit that produced each Docker image build.
- 88c5a8d: Attach authenticated user IDs to Sentry events in the API and web apps.
- 0df3308: Added `SIGNUPS_ENABLED` environment variable to allowing new users to sign themselves up.
- Updated dependencies [e852fac]
  - @kixvault/shared@0.0.2

## 0.0.3

### Patch Changes

- 0043e1c: Fix API Docker build sourcemap upload by installing CA certificates for sentry-cli TLS verification.

## 0.0.2

### Patch Changes

- f9512c4: Fix release workflow Docker builds by setting up Buildx before exporting GitHub Actions build cache.

## 0.0.1

### Patch Changes

- b788c21: Added smoke test for deployment by validating that the Docker Compose services are available.
- 8c22ab4: Added sneaker release dates & descriptions.
- f866576: Updated @hono/zod-validator from 0.7.6 to 0.8.0, @vitejs/plugin-react from 4.7.0 to 6.0.2, drizzle-orm from 0.44.7 to 0.45.2, lucide-react from 0.525.0 to 1.17.0, typescript from 5.9.3 to 6.0.3, vite from 7.3.6 to 8.0.16, zod from 3.25.76 to 4.4.3 (version-update:semver-major).
- 0c8af25: Adds changeset-driven release workflow that builds and pushes Docker images to GHCR.
- 054b653: Made purchase price optional.
- ddd5829: Added sneaker nicknames and dynamically built catalog URL.
- 054b653: Fixed tests truncating all tables in a development database.
- d352853: Added automated unit and integration tests.
- 610d838: Added searching for sneakers in StockX & GOAT via KicksDB integration.
- 77ee015: Initial MVP setup.
- 5a51b4d: Added `POST /api/sneakers/from-catalog` to re-fetch catalog product data server-side on create and moved manual create to `POST /api/sneakers/custom`.
- d945b27: Added test coverage with upload to Codecov.
- 50cbcb6: Set up Sentry integration.
- 610d838: Added searching across multiple fields using tsvector.
