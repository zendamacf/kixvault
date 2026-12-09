# @kixvault/db

## 0.7.0

### Minor Changes

- a17f4ef: Set your own market value for a pair. It is used only when StockX has no price for the pair, is labeled "Manual" on cards and in the table, and counts toward the collection's market value and gain/loss, with a note in the collection summary saying how many pairs use your own value. Analytics, price history and monthly summaries still use StockX prices only.
- bdc2136: Market prices now follow a pair's or grail's size system. A women's 8 on a unisex release is priced from StockX's "8W" and a youth 5 from "5Y", instead of the men's size with the same number, and both get price history. Pairs, grails and price history of women's-only releases move to women's sizes, so they keep their prices. Price ranges stay on a release's main sizes: men's for unisex releases, women's for women's-only ones.
- 59aa2f0: Mark a pair or grail's size as men's, women's or youth. Women's and youth sizes show as "8W" and "5Y" in the collection, wear and history lists, and in full on the pair's page. Adding a women's-only release from StockX pre-selects women's sizes, and moving a grail to the collection keeps its size system. Existing pairs and grails stay men's until you change them.

## 0.6.0

### Minor Changes

- 13b7a00: Add monthly summaries of your collection. Past months are added for existing users on the first run.
- b33620d: Add an in-app notification feed. New users get a welcome notification. A daily job deletes notifications older than 3 months.
- 246556e: Add wear reminders for unworn pairs or pairs you haven't worn in a while. You can turn reminders off or change the number of days before a reminder is sent on the Settings page.

### Patch Changes

- 5f4e588: Updated dependencies:
  - drizzle-orm from 0.45.3 to 0.45.4
  - postgres from 3.4.9 to 4.0.0
  - @types/bun from 1.4.2 to 1.4.4

## 0.5.0

### Minor Changes

- d0effbe: Add `users.currency` and the `exchange_rates` table.

## 0.4.0

### Minor Changes

- f1ccdeb: Add columns to keep a record of a pair that left the vault. They hold the departure type, date, sale price, and notes. Add the `departure_type` enum and an index on user and departure type.

### Patch Changes

- 02e6eb9: Make the API Docker image smaller. Use the Alpine base image. Install only production dependencies. Run migrations with a script instead of drizzle-kit.

## 0.3.0

### Minor Changes

- 4f604f2: Add wear tracking. Log a wear from the Log wear button, the sneaker page, or the Wears calendar. The first wear of a deadstock pair changes its condition to lightly worn. After 15 and 40 wears, the sneaker page suggests the next condition.
- dc82772: Add email verification for new signups. When a Resend API key is set, new accounts must confirm their email before they can sign in. Without a key, emails are logged to the console and signups work as before.
- a5613cf: Add password recovery. Verified accounts can request a single-use, one-hour reset link by email. Requests are rate limited to reduce chances of abuse, and a successful reset signs out every existing session.

## 0.2.1

### Patch Changes

- 520967b: Updated @biomejs/biome from 2.5.11 to 2.5.12, @changesets/cli from 3.0.1 to 3.0.2, @sentry/bun from 10.73.0 to 10.74.0, @sentry/hono from 10.73.0 to 10.74.0, hono from 4.13.5 to 4.13.7, @types/bun from 1.4.0 to 1.4.2, @sentry/react from 10.73.0 to 10.74.0, @tanstack/react-router from 1.170.32 to 1.170.34, lucide-react from 1.39.0 to 1.43.0, react from 19.2.8 to 19.3.0, @types/react from 19.2.18 to 19.3.0, react-dom from 19.2.8 to 19.3.0, @types/react-dom from 19.2.5 to 19.3.0, shadcn from 4.20.1 to 4.21.0, zod from 4.5.4 to 4.6.1, @happy-dom/global-registrator from 20.13.2 to 20.14.3, @tanstack/router-cli from 1.167.33 to 1.167.35, @tanstack/router-plugin from 1.168.35 to 1.168.37, @types/react from 19.2.18 to 19.3.0, @types/react-dom from 19.2.5 to 19.3.0 (version-update:semver-minor).
- e3da34e: Updated @sentry/bun from 10.75.0 to 11.0.0, @sentry/hono from 10.75.0 to 11.0.0, drizzle-orm from 0.45.2 to 0.45.3, @sentry/react from 10.75.0 to 11.0.0, @tanstack/react-query from 5.103.1 to 5.103.2, @tanstack/react-router from 1.170.38 to 1.170.39, lucide-react from 1.46.0 to 1.48.0, drizzle-kit from 0.31.10 to 0.31.11 (version-update:semver-major).

## 0.2.0

### Minor Changes

- 10c90e4: Save sneakers you want but do not own yet in **Grails**, separate from your vault. Add from StockX search or manual entry, edit priorities, and move a pair into your collection when you finally cop it.
- 30517e5: You can review recent sign-ins and collection changes from **Activity** in your profile menu. History is kept for about 90 days.

### Patch Changes

- 506c09a: Updated @biomejs/biome from 2.5.9 to 2.5.10, @sentry/bun from 10.70.0 to 10.71.0, @sentry/hono from 10.70.0 to 10.71.0, hono from 4.13.3 to 4.13.5, sharp from 0.35.3 to 0.35.4, @types/bun from 1.3.14 to 1.4.0, @sentry/react from 10.70.0 to 10.71.0, @tanstack/react-query from 5.101.4 to 5.102.6, @tanstack/react-router from 1.170.31 to 1.170.32, lucide-react from 1.33.0 to 1.34.0, react-hook-form from 7.85.0 to 7.86.0, shadcn from 4.18.0 to 4.19.0, @happy-dom/global-registrator from 20.11.6 to 20.11.8, @tanstack/router-cli from 1.167.32 to 1.167.33, @tanstack/router-plugin from 1.168.34 to 1.168.35, @types/react-dom from 19.2.4 to 19.2.5 (version-update:semver-minor).

## 0.1.1

### Patch Changes

- 2dfcbc8: Remove remaining GOAT catalog support, including historic DB links and pricing data.

## 0.1.0

### Minor Changes

- c35d5f9: Add catalog market pricing foundation: product price cache, price storage on catalog sneaker creation, and enriched sneaker API responses.
- e8d5218: Add weekly pricing refresh scheduler: pricing refresh job, run tracking table, and dedicated Compose scheduler service.
- 37932c1: Add local sneaker image storage with a database schema, Docker volume support, and an image serve route that falls back to remote source URLs.
- cae80f0: Enforce a single primary image per sneaker (360 gallery frames remain separate), return `primaryImage` from the API instead of an `images` array, and serve stored primary images at `/api/images/:sneakerId`.
- 00d0a3a: Add a `sneaker_images` table and API support for storing multiple sneaker image URLs per pair.
- 0d58a95: Store StockX primary images as a one-to-one sneaker relationship and persist 360 gallery frames in a separate table for future animation support.

## 0.0.1

### Patch Changes

- 8c22ab4: Added sneaker release dates & descriptions.
- f866576: Updated @hono/zod-validator from 0.7.6 to 0.8.0, @vitejs/plugin-react from 4.7.0 to 6.0.2, drizzle-orm from 0.44.7 to 0.45.2, lucide-react from 0.525.0 to 1.17.0, typescript from 5.9.3 to 6.0.3, vite from 7.3.6 to 8.0.16, zod from 3.25.76 to 4.4.3 (version-update:semver-major).
- 054b653: Made purchase price optional.
- ddd5829: Added sneaker nicknames and dynamically built catalog URL.
- 0f87127: Added automated unit tests.
- 610d838: Added searching for sneakers in StockX & GOAT via KicksDB integration.
- 77ee015: Initial MVP setup.
- d945b27: Added test coverage with upload to Codecov.
- 610d838: Added searching across multiple fields using tsvector.
