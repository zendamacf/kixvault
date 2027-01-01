# @kixvault/web

## 0.16.1

### Patch Changes

- e72aa86: Updated dependencies:
  
  - @hookform/resolvers from 7.0.1 to 7.0.10
  - @sentry/react from 11.10.0 to 11.22.0
  - @sentry/vite-plugin from 11.10.0 to 11.22.0
  - @tailwindcss/vite from 4.3.3 to 4.3.5
  - @tanstack/react-query from 5.105.0 to 5.108.4
  - @tanstack/router-cli from 1.167.46 to 1.168.1
  - @tanstack/router-plugin from 1.168.48 to 1.170.0
  - @types/bun from 1.4.4 to 1.4.5
  - @types/react from 19.3.0 to 19.3.3
  - @vitejs/plugin-react from 6.1.2 to 6.3.0
  - hono from 4.13.16 to 4.13.23
  - i18next from 26.6.0 to 27.2.10
  - lucide-react from 1.66.0 to 1.86.0
  - react-hook-form from 7.91.0 to 7.92.0
  - react-i18next from 17.1.9 to 18.0.3
  - recharts from 3.10.1 to 3.11.3
  - shadcn from 4.23.0 to 4.23.1
  - tailwind-merge from 3.7.0 to 3.7.3
  - tailwindcss from 4.3.3 to 4.3.5
  - vite from 8.3.5 to 8.4.1

## 0.16.0

### Minor Changes

- e64ba04: Save where each pair is stored. Pick a location when you add or edit a pair, filter your collection by location, and manage your locations in settings.
- 5cb0377: Add a chart of pairs per location to analytics. It appears when a pair has a location.

## 0.15.0

### Minor Changes

- 940ea61: Add the best-value pair to the Analytics cost-per-wear tile and month initials under the wears bars, count up the monthly summary's collection value and price change like the other pages, show grail priority as bars alone in the phone grail table so it no longer runs off the edge, and stop monthly summary pair names from repeating the brand ("Nike Nike Air Max").
- a666484: Let the colorway show up on large surfaces: a faint accent wash behind app pages, an accent underline on the active nav link, and an accent-tinted headline tile on Analytics. The accent stays off small text.
- daf9140: Give the first-run empty states a ghost shelf of pairs that rise into place, and add a three-step "how it works" list to the empty collection. Grail priority is now a three-bar chip that reads from its shape, with the accent reserved for high priority.
- b77663f: Make the collection feel livelier: pair tiles rise in and lift on hover, headline values count up, and card captions no longer repeat a brand the model name already starts with (for example "Jordan Jordan 4 Retro") or show "Paid —" when there is no price.
- a4e2dc5: Celebrate collection milestones with confetti and a toast: pair counts of 10, 25, 50, 100, 250 and 500, and collection values of $1k, $2.5k, $5k, $10k, $25k, $50k and $100k. Each fires once, remembered in the browser, and a collection that was already past a milestone is learned silently.
- 573a1d7: Tighten the page headers and enrich the analytics tiles: the collection toolbar fits on one row on wide screens, the summary notes share a line, the collection value tile gets a sparkline and a change pill, the pairs tile shows the brand mix, wears this month gets mini bars, and the History header counts up and sits closer to its list.

### Patch Changes

- bb32c03: Nudge the accent in the Chicago and Bred dark colorways so white text on it meets 4.5:1 (it was 4.48), and add a test that checks the accent and its foreground in every colorway and mode.
- b60d148: Stop the sneaker detail and grail edit headings from repeating a brand the model name already starts with (for example "Jordan Jordan 4 Retro"), and stop the detail page and catalog summary from printing the colorway again when it is the same as the nickname.

## 0.14.0

### Minor Changes

- 7cc5032: Open the Analytics page with the collection's current value, its 30-day change and a few headline numbers, and add a time range (30 days, 90 days, 1 year, all time) for the value, grail and wears charts.
- 7cc5032: Redraw the Analytics charts. Pairs added and removed are marked on the collection value chart, condition and authenticity are single bars instead of donuts, brands and sizes are thinner ranked bars, and the wears chart shows a total until wears span three months.
- 7cc5032: Add a Chart/Table toggle to the Analytics charts so every chart has a text alternative.
- 7cc5032: Lead the Analytics realized gains card with the amount, and link to add a missing purchase price.
- ffa94bb: Give the collection and grails pages one shared layout. Grails gain search, a priority filter, sorting and a list view, and their cards show the release date of upcoming pairs instead of notes. The collection toolbar is reorganized with a result count, and "no matches" states are more compact.
- 1723f48: Bring the monthly summary in line with the analytics page. It uses the same cards, stat tiles and most worn list (with thumbnails), no longer repeats the value figures in a second card, shows what the added and retired pairs were worth, and links back to the collection. Pair pages opened from a summary link back to that month.
- 1723f48: Add detail to the monthly summary. A "How value moved" card walks from the value at the start of the month to the value at its end, the price change tile shows a percentage, the wears and pairs worn tiles compare with last month and with the pairs you had, and a chart shows wears by day. Summaries saved before this are rebuilt by the next summary job run, without a new notification.
- f5f5805: Mark the collection value chart with dashed lines where pairs were added or removed, and name them in the tooltip.
- 6cc50f8: Redesign the Wears calendar. Days are separate tiles, with worn days raised and tinted in your colorway, and a summary above the calendar shows the month's wears, pairs and most worn pair. The day dialog has larger images and an "Add a pair" button that is highlighted when the day is empty.
- 6cc50f8: Show the Wears page as a list of days on phones, with larger sneaker images. The Today button also scrolls to today.

### Patch Changes

- 7cc5032: Re-step chart colors in every dark colorway so they are easier to read and tell apart, and make chart axis labels legible in dark mode.
- 6cc50f8: Animate a newly logged wear into its day on the Wears page. The animation is off when you prefer reduced motion.

## 0.13.0

### Minor Changes

- 0623f22: Show confetti when you log a wear.

## 0.12.0

### Minor Changes

- f8551ab: Add rep tracking. Turn it on in Settings to mark a pair as a rep when you add or edit it, with an optional batch.

## 0.11.0

### Minor Changes

- 1a97066: Track market prices for grails, with an optional size.
- a17f4ef: Set your own market value for a pair, used when StockX has no price.
- 4006417: Add a size donut chart to analytics.
- 59aa2f0: Mark sizes as men's, women's or youth.
- bdc2136: Price pairs and grails by size system.

### Patch Changes

- 5e23daf: Show the muted logo in empty and error states.

## 0.10.0

### Minor Changes

- 77ab664: Make the web app installable as a Progressive Web App. A service worker caches the app shell, and a toast asks the user to reload when a new version is deployed. nginx now sets cache headers, so a new deploy is seen at once.
- 13b7a00: Add monthly summaries of your collection. Past months are added for existing users on the first run.
- b33620d: Add an in-app notification feed. New users get a welcome notification. A daily job deletes notifications older than 3 months.
- 246556e: Add wear reminders for unworn pairs or pairs you haven't worn in a while. You can turn reminders off or change the number of days before a reminder is sent on the Settings page.

### Patch Changes

- 5f4e588: Updated dependencies:
  - @hookform/resolvers from 5.9.1 to 7.0.1
  - @sentry/react from 11.2.0 to 11.10.0
  - @tanstack/react-query from 5.104.0 to 5.105.0
  - @tanstack/react-router from 1.170.41 to 1.170.46
  - hono from 4.13.13 to 4.13.16
  - i18next from 26.4.2 to 26.6.0
  - lucide-react from 1.49.0 to 1.66.0
  - radix-ui from 1.6.7 to 1.8.1
  - react from 19.3.0 to 19.3.1
  - react-dom from 19.3.0 to 19.3.1
  - react-hook-form from 7.89.0 to 7.91.0
  - react-i18next from 17.0.15 to 17.1.9
  - recharts from 3.8.0 to 3.10.1
  - shadcn from 4.21.1 to 4.23.0
  - zod from 4.6.5 to 4.6.7
  - @happy-dom/global-registrator from 20.14.5 to 21.0.4
  - @sentry/vite-plugin from 5.4.0 to 11.10.0
  - @tanstack/router-cli from 1.167.40 to 1.167.46
  - @tanstack/router-plugin from 1.168.42 to 1.168.48
  - @types/bun from 1.4.2 to 1.4.4
  - @vitejs/plugin-react from 6.1.1 to 6.1.2
  - vite from 8.3.2 to 8.3.5

## 0.9.0

### Minor Changes

- 334949a: Separate light/dark mode from the colorway: every colorway now has a light and a dark palette, and a new Mode setting (System, Light, Dark) sits in the theme menu.

## 0.8.0

### Minor Changes

- cd4be96: Add an About dialog to the footer. It has a disclaimer that KixVault is not affiliated with StockX.
- 904db88: Add four colorway themes: Pine Green, Court Purple, Infrared and Thunder.

### Patch Changes

- f838bdb: Fix the sort detail on sneaker cards. On narrow screens, it now moves to a new line and does not go into the next card.
- Updated dependencies [aebef39]
  - @kixvault/api@1.0.0

## 0.7.0

### Minor Changes

- 2e8d2fc: Add a grid/list view toggle to the collection and simplify the grid cards.
- 3500aba: Add an Export CSV button to the settings page.
- d0effbe: Show and enter prices in the currency chosen in the new Settings page.
- 5b10426: Sort the collection by number of wears (most or least worn).

### Patch Changes

- Updated dependencies [3500aba]
- Updated dependencies [3500aba]
- Updated dependencies [d0effbe]
- Updated dependencies [d0effbe]
- Updated dependencies [5b10426]
- Updated dependencies [5b10426]
  - @kixvault/api@0.6.0
  - @kixvault/shared@0.4.0

## 0.6.0

### Minor Changes

- 707b41e: Show cost per wear on the sneaker page and the Analytics page.
- f1ccdeb: Add a Remove from vault action. You can retire a pair as sold, donated, gifted, traded, lost, or other, and keep its history. You can still delete a pair for good. Add a History page to see and restore retired pairs. Add a Realized gains card to Analytics.

### Patch Changes

- Updated dependencies [707b41e]
- Updated dependencies [707b41e]
- Updated dependencies [f1ccdeb]
- Updated dependencies [f1ccdeb]
- Updated dependencies [02e6eb9]
  - @kixvault/api@0.5.0
  - @kixvault/shared@0.3.0

## 0.5.0

### Minor Changes

- 23a3d75: Show confetti when you add a sneaker. The effect is bigger when a grail moves to your collection.

### Patch Changes

- Updated dependencies [8e25f62]
  - @kixvault/api@0.4.0

## 0.4.1

### Patch Changes

- f4c398f: Fix the Collection sort options showing only "asc" and "desc", and the Activity page showing raw keys instead of event labels.

## 0.4.0

### Minor Changes

- eb14557: Redesign the KixVault logo and clean up the login page.
- 4f604f2: Add wear tracking. Log a wear from the Log wear button, the sneaker page, or the Wears calendar. The first wear of a deadstock pair changes its condition to lightly worn. After 15 and 40 wears, the sneaker page suggests the next condition.
- dc82772: Add email verification for new signups. When a Resend API key is set, new accounts must confirm their email before they can sign in. Without a key, emails are logged to the console and signups work as before.
- a5613cf: Add password recovery. Verified accounts can request a single-use, one-hour reset link by email. Requests are rate limited to reduce chances of abuse, and a successful reset signs out every existing session.
- 9835cca: Add a price history chart to the sneaker page. Market price snapshots are plotted over time, and hovering the dashed line shows what you paid. Switch between the chart (default) and the table.
- c6ef047: Add an Analytics page with charts for your collection's market value over time, wears per month, your most-worn pairs, and breakdowns by brand and condition.
- 121b583: Move all user-facing web copy and email content into translation files. Currently only US English is supported.

## 0.3.0

### Minor Changes

- 0bea029: Redesign the web app's look and feel.
  
  - New stage-and-tile palette with a box-orange accent, Bricolage Grotesque headings, an ink header with a sneaker app mark and favicon, and a split-screen sign in and sign up.
  - The collection page now opens with a one-sentence summary and a single filter toolbar above borderless shoe tiles.
  - Grails, activity, sneaker detail and the add and edit forms follow the same style.
  - Also adds a 404 page, a skip-to-content link, a keyboard-accessible add mode switch, and sentence-case condition labels, and keeps the current results on screen while filters load.
  - Removes the per-brand badge colours.
- 1b8bcdf: Replace Light, Dark and System with sneaker colorway themes.
  
  - Pick from Shattered Backboard (the new default), Chicago, UNC, Panda, Bred, Royal and Mocha from the palette menu in the header.
  - Your previous light or dark choice is reset to the default theme.

### Patch Changes

- a209bfe: Add a footer with a link to the GitHub repository and the app version.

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
- Updated dependencies [7b8fd26]
- Updated dependencies [534cb52]
- Updated dependencies [7c842d5]
  - @kixvault/api@0.2.1
  - @kixvault/shared@0.1.3

## 0.2.0

### Minor Changes

- 10c90e4: Save sneakers you want but do not own yet in **Grails**, separate from your vault. Add from StockX search or manual entry, edit priorities, and move a pair into your collection when you finally cop it.
- 30517e5: You can review recent sign-ins and collection changes from **Activity** in your profile menu. History is kept for about 90 days.
- c06f0ae: Add i18next foundation with English catalogs and migrate the login screen to message keys. Closes #100.
- 92f30cb: Add optional Umami pageview analytics with runtime Docker configuration.
- 0a0a78a: Track Umami custom events for auth and collection actions.

### Patch Changes

- 27cac61: Re-enable Biome `noLabelWithoutControl` for stricter web accessibility linting.
- 506c09a: Updated @biomejs/biome from 2.5.9 to 2.5.10, @sentry/bun from 10.70.0 to 10.71.0, @sentry/hono from 10.70.0 to 10.71.0, hono from 4.13.3 to 4.13.5, sharp from 0.35.3 to 0.35.4, @types/bun from 1.3.14 to 1.4.0, @sentry/react from 10.70.0 to 10.71.0, @tanstack/react-query from 5.101.4 to 5.102.6, @tanstack/react-router from 1.170.31 to 1.170.32, lucide-react from 1.33.0 to 1.34.0, react-hook-form from 7.85.0 to 7.86.0, shadcn from 4.18.0 to 4.19.0, @happy-dom/global-registrator from 20.11.6 to 20.11.8, @tanstack/router-cli from 1.167.32 to 1.167.33, @tanstack/router-plugin from 1.168.34 to 1.168.35, @types/react-dom from 19.2.4 to 19.2.5 (version-update:semver-minor).
- c742b1d: Updated @biomejs/biome from 2.5.8 to 2.5.9, @changesets/cli from 3.0.0 to 3.0.1, hono from 4.13.1 to 4.13.3, @hookform/resolvers from 5.7.1 to 5.9.1, @tanstack/react-router from 1.170.27 to 1.170.31, lucide-react from 1.31.0 to 1.33.0, shadcn from 4.17.0 to 4.18.0, @happy-dom/global-registrator from 20.11.2 to 20.11.6, @tanstack/router-cli from 1.167.28 to 1.167.32, @tanstack/router-plugin from 1.168.30 to 1.168.34, @vitejs/plugin-react from 6.0.5 to 6.1.0, vite from 8.2.1 to 8.2.2 (version-update:semver-minor).
- 1830df5: Add standard security headers to the production nginx config for the web SPA.

## 0.1.2

### Patch Changes

- ebfefff: Updated @biomejs/biome from 2.5.4 to 2.5.5, @sentry/bun from 10.65.0 to 10.67.0, @sentry/hono from 10.65.0 to 10.67.0, hono from 4.12.30 to 4.12.31, @sentry/cli from 3.6.0 to 3.6.2, @fontsource-variable/geist from 5.2.9 to 5.3.0, @sentry/react from 10.65.0 to 10.67.0, @tanstack/react-query from 5.101.2 to 5.101.4, lucide-react from 1.24.0 to 1.25.0, radix-ui from 1.6.2 to 1.6.5, react from 19.2.7 to 19.2.8, react-dom from 19.2.7 to 19.2.8, react-hook-form from 7.81.0 to 7.82.0, shadcn from 4.13.0 to 4.14.0, @happy-dom/global-registrator from 20.10.6 to 20.11.1, @tailwindcss/vite from 4.3.2 to 4.3.3, @tanstack/router-cli from 1.167.19 to 1.167.21, @tanstack/router-plugin from 1.168.20 to 1.168.23, @vitejs/plugin-react from 6.0.3 to 6.0.4, tailwindcss from 4.3.2 to 4.3.3, vite from 8.1.4 to 8.1.5 (version-update:semver-minor).
- 4a84e74: Updated @biomejs/biome from 2.5.5 to 2.5.7, @sentry/bun from 10.67.0 to 10.69.0, @sentry/hono from 10.67.0 to 10.69.0, hono from 4.12.31 to 4.13.0, ioredis from 5.11.1 to 6.0.0, @hookform/resolvers from 5.4.0 to 5.7.1, @sentry/react from 10.67.0 to 10.69.0, @tanstack/react-router from 1.170.18 to 1.170.20, lucide-react from 1.25.0 to 1.28.0, radix-ui from 1.6.5 to 1.6.7, react-hook-form from 7.82.0 to 7.84.0, shadcn from 4.14.0 to 4.16.1, @tanstack/router-cli from 1.167.21 to 1.167.23, @tanstack/router-plugin from 1.168.23 to 1.168.25, @types/react from 19.2.17 to 19.2.18, @types/react-dom from 19.2.3 to 19.2.4, @vitejs/plugin-react from 6.0.4 to 6.0.5, vite from 8.1.5 to 8.2.0 (version-update:semver-major).
- 21324a9: Updated @biomejs/biome from 2.5.3 to 2.5.4, @changesets/cli from 2.31.0 to 2.31.1, @hono/zod-validator from 0.8.0 to 0.9.0, hono from 4.12.29 to 4.12.30, @tanstack/react-router from 1.170.17 to 1.170.18, lucide-react from 1.23.0 to 1.24.0, @tanstack/router-cli from 1.167.18 to 1.167.19, @tanstack/router-plugin from 1.168.19 to 1.168.20 (version-update:semver-minor).
- 394d65b: Updated lucide-react from 1.21.0 to 1.23.0, vite from 8.1.0 to 8.1.3 (version-update:semver-minor).
- 150ce09: Updated typescript from 6.0.3 to 7.0.2, vite from 8.1.3 to 8.1.4 (version-update:semver-major).
- 3282b64: Updated @vitejs/plugin-react from 6.0.2 to 6.0.3, vite from 8.0.16 to 8.1.0 (version-update:semver-minor).
- 47da7e8: Updated @biomejs/biome from 2.5.7 to 2.5.8, @changesets/cli from 2.31.1 to 3.0.0, @sentry/bun from 10.69.0 to 10.70.0, @sentry/hono from 10.69.0 to 10.70.0, hono from 4.13.0 to 4.13.1, @sentry/react from 10.69.0 to 10.70.0, @tanstack/react-router from 1.170.20 to 1.170.27, lucide-react from 1.28.0 to 1.31.0, react-hook-form from 7.84.0 to 7.85.0, shadcn from 4.16.1 to 4.17.0, sonner from 2.0.7 to 2.0.8, @happy-dom/global-registrator from 20.11.1 to 20.11.2, @tanstack/router-cli from 1.167.23 to 1.167.28, @tanstack/router-plugin from 1.168.25 to 1.168.30, vite from 8.2.0 to 8.2.1 (version-update:semver-major).

## 0.1.1

### Patch Changes

- 73a847f: Removed labels from displayed SKU's.
- 2dfcbc8: Remove remaining GOAT catalog support, including historic DB links and pricing data.

## 0.1.0

### Minor Changes

- b497fc7: Add collection market value stats and per-sneaker price history from stored snapshots.
- b516b67: Show catalog market prices during sneaker selection and on collection cards and detail pages.
- 9bb478a: Add lazy-loaded image carousels across the collection and sneaker views, and remove the deprecated sneaker `imageUrl` field from API responses.

### Patch Changes

- 0aa277d: Add CDN preconnect hints for StockX and GOAT image hosts to reduce first-image load latency.
- b14eafe: Lazy-render sneaker image carousel slides so only the active slide and its neighbor mount image elements.
- cae80f0: Enforce a single primary image per sneaker (360 gallery frames remain separate), return `primaryImage` from the API instead of an `images` array, and serve stored primary images at `/api/images/:sneakerId`.
- c69205a: Show only the primary sneaker image in collection and detail views, and remove the unused carousel UI primitive.
- 8709445: Simplify catalog APIs and clients to StockX-only routes by removing marketplace parameters and GOAT CDN preconnect hints.
- 7a20ebf: Remove the GOAT marketplace selector from catalog search and default new sneaker lookups to StockX.
- 4f4deef: Updated market prices to display for all wear conditions.
- 333a82c: Fixed sneaker card condition badge overflowing, refactored condition badge into component, and updated layout of sneaker detail page.

## 0.0.4

### Patch Changes

- e852fac: Increase catalog search debounce to 2 seconds and require at least 3 characters before searching.
- e20824f: Updated @happy-dom/global-registrator from 17.6.3 to 20.10.6, lucide-react from 1.17.0 to 1.20.0 (version-update:semver-major).
- 76ea3f8: Pass `SENTRY_AUTH_TOKEN` as a Docker BuildKit secret during image builds instead of a build arg.
- 76ea3f8: Fixed web Docker source map uploads by installing CA certificates, setting an explicit Sentry release name, and removing map files after upload. Removed the unnecessary `SENTRY_RELEASE` override from deployment documentation.
- 02c04c0: Associate Sentry releases with the Git commit that produced each Docker image build.
- 88c5a8d: Attach authenticated user IDs to Sentry events in the API and web apps.
- 0df3308: Added `SIGNUPS_ENABLED` environment variable to allowing new users to sign themselves up.
- 76ea3f8: Added root route error handling with a fallback UI and Sentry reporting for TanStack Router errors.

## 0.0.3

### Patch Changes

- Updated dependencies [0043e1c]
  - @kixvault/api@0.0.3

## 0.0.2

### Patch Changes

- f9512c4: Fix release workflow Docker builds by setting up Buildx before exporting GitHub Actions build cache.

## 0.0.1

### Patch Changes

- b788c21: Added smoke test for deployment by validating that the Docker Compose services are available.
- 0c8af25: Restricted Sentry to production environments.
- 5a51b4d: Limited catalog-linked sneaker edits to collection fields only.
- 5a51b4d: Added documentation of components.
- 8c22ab4: Added sneaker release dates & descriptions.
- d352853: Added automated unit tests.
- f866576: Updated @hono/zod-validator from 0.7.6 to 0.8.0, @vitejs/plugin-react from 4.7.0 to 6.0.2, drizzle-orm from 0.44.7 to 0.45.2, lucide-react from 0.525.0 to 1.17.0, typescript from 5.9.3 to 6.0.3, vite from 7.3.6 to 8.0.16, zod from 3.25.76 to 4.4.3 (version-update:semver-major).
- 0c8af25: Adds changeset-driven release workflow that builds and pushes Docker images to GHCR.
- 054b653: Made purchase price optional.
- 5be7002: Added theming, along with brand-specific badges.
- ddd5829: Added sneaker nicknames and dynamically built catalog URL.
- 610d838: Added searching for sneakers in StockX & GOAT via KicksDB integration.
- 77ee015: Initial MVP setup.
- 5a51b4d: Improved sneaker page layout with shared back links, consistent page width, catalog search view transitions, and larger catalog thumbnails.
- 5a51b4d: Split sneaker add flow into separate catalog search and manual entry forms.
- d945b27: Added test coverage with upload to Codecov.
- 50cbcb6: Set up Sentry integration.
- 610d838: Added searching across multiple fields using tsvector.
- 054b653: Adopted shadcn/ui components instead of bespoke components.
