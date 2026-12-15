# KixVault Web

## Visual design

Styling is Tailwind v4 with the tokens in `src/index.css`.

- **Surfaces:** the page is a grey "stage" (`bg-background`). Shoes, summaries and tables sit on "plinths" (`bg-card`). Form fields use `bg-card` too, so they stand out against the stage. Avoid nesting card-coloured blocks inside each other.
- **Themes:** colorway and light/dark mode are independent. Each sneaker colorway (Shattered Backboard is the default, plus Chicago, UNC, Panda, Pine Green, Court Purple, Infrared, Bred, Royal, Mocha and Thunder) has a light `[data-theme='id']` token block and a dark `.dark[data-theme='id']` block in `src/index.css`. Mode (System, Light or Dark) is handled by `ModeProvider` in `src/components/theme/mode.tsx`, which toggles the `dark` class on `<html>`; the `dark:` variant follows it. `src/components/theme/themes.ts` is the colorway registry. To add a colorway, add a registry entry and both token blocks; `themes.unit.test.ts` checks they agree.
- **Accent:** `primary` is the colorway's accent and its `primary-foreground` is chosen per theme so the pair meets WCAG AA (white on box orange fails, so Shattered Backboard uses dark text). Do not use the accent for small text. Money uses `text-gain` and `text-loss`.
- **Chrome:** the header and the auth brand panel use the `chrome` tokens, which are dark in every colorway and mode.
- **Type:** Geist for body text and Bricolage Grotesque for headings, the wordmark and prices (`font-heading`).
- **Sneaker artwork:** the logo (`BrandLockup`, `LogoMark` for muted placeholders, and the themed favicon) draws from `src/components/layout/sneaker-pair-art.ts`. `public/favicon.svg` is a static copy, and `sneaker-pair-art.unit.test.ts` fails if the two drift apart.
- **Motion:** every effect is behind `prefers-reduced-motion` (CSS) or the check in `useCountUp` (JS). Pair tiles rise in, the first eight a beat apart (`.pair-grid` in `src/index.css`). On hover a tile lifts and the shoe photo tilts, which is fine for a large photo, but keep rotate and scale off small graphics, which render with jagged edges. Headline money figures count up once per session (`src/lib/use-count-up.ts`). The brand mark's eyelets animate on hover, and only colours change. The confetti in `src/lib/celebrate.ts` is shown when a sneaker is added or a grail moves to the collection. The test setup reports reduced motion so tests see final values.

## Installable app (PWA)

The app is a Progressive Web App, set up by `vite-plugin-pwa` in `vite.config.ts`.

- **Manifest:** `src/lib/pwa-manifest.ts`. Browsers offer "Install" (or "Add to Home Screen" on iOS) only in a production build served over HTTPS or on `localhost`. The service worker is off in `bun run dev`. Use `bun run build && bun run preview` to try it.
- **Icons:** the PNG icons in `public/` are made from `public/favicon.svg` by `bun run pwa:icons` (config in `pwa-assets.config.ts`). Run it again and commit the PNGs when the artwork changes. Installed icons always use the default orange, because manifest icons cannot follow the colorway. `ThemeFavicon` keeps the `theme-color` meta tag in the active colorway's chrome colour.
- **Service worker:** it precaches only the built app shell. API calls, sneaker images and `runtime-config.js` always go to the network, and there is no offline mode.
- **Updates:** `PwaUpdatePrompt` checks for a new version every hour and when the app is shown again. It then shows a toast with **Reload**. The app never reloads by itself, so a half-filled form is not lost.
- **Caching:** `nginx.conf` sends `no-cache` for `index.html`, `sw.js`, the manifest and `runtime-config.js`, and a one-year `immutable` cache for the hashed files in `/assets/`. If you put a CDN or proxy in front of the `web` container, keep these headers.

## Internationalization

The app uses [i18next](https://www.i18next.com/) and [react-i18next](https://react.i18next.com/). English (`en`, US spelling) is the only locale today and the fallback for any other.

- Message catalogs live in `src/i18n/locales/<locale>.json`. `src/i18n/index.ts` registers them and is imported by `src/main.tsx` and the test preload.
- In components use `const { t } = useTranslation();`. Outside components (`src/lib`) use `i18n.t(...)` from `@/i18n`.
- Sentences with markup use `<Trans i18nKey="..." components={{ strong: <strong /> }} />`, with the tags written in the string (`"<strong>{{count}}</strong> grails"`).
- Counts use plural keys: `pairCount_one` and `pairCount_other`, called as `t('pairCount', { count })`.
- Currency and date formatting in `src/lib/utils.ts` read the active locale through `getActiveLocale()`.

### Adding strings

1. Add a key to `src/i18n/locales/en.json`, grouped by feature (`login.*`, `grails.*`). Use US spelling ("color", "gray").
2. Replace the hard-coded copy with `t('your.key')`. Keep the key a string literal where you can: `i18n.unit.test.ts` scans the source and fails if a literal key is missing from `en.json`. Keys built at runtime (`` t(`condition.${value}`) ``) are not checked, so add every variant.
3. Never concatenate translated fragments into a sentence. Give the whole sentence one key with `{{placeholders}}`, because word order differs between languages.
4. Run `bun run lint` and `bun test` in `apps/web`.

### Adding a language

Using French (`fr`) as the example:

1. **Web catalog.** Copy `src/i18n/locales/en.json` to `fr.json` and translate the values. Keep every key, `{{placeholder}}` and `<tag>` as they are. Plural suffixes follow the language's [plural categories](https://www.i18next.com/translation-function/plurals): French needs `_one`, `_many` and `_other`, while Russian also needs `_few`.
2. **Register it.** In `src/i18n/index.ts`, import the file, add `fr: { translation: fr }` to `resources`, and add `'fr'` to `supportedLocales`.
3. **Choose when it is used.** The app currently starts in `defaultLocale` and never detects a language. Add a language picker that calls `i18n.changeLanguage('fr')`, or `i18next-browser-languagedetector`, and persist the choice. Also set `<html lang>` from the active language.
4. **Emails.** Emails are rendered by the API, with their own catalog:
   - Copy `apps/api/src/lib/email/locales/en.json` to `fr.json` and translate it.
   - In `apps/api/src/lib/email/i18n.ts`, import it, add it to `resources`, and add `'fr'` to `supportedEmailLocales`.
   - Nothing else is needed. `src/lib/api.ts` sends `Accept-Language: <getActiveLocale()>` on every request, the API's locale middleware picks the best supported match, and the auth routes pass it to the email templates. The UI and the emails therefore always use the same language.
5. **Check it.** Add the locale to the tests (`i18n.unit.test.ts` for the web, `templates.unit.test.ts` for emails) and compare the new file's keys against `en.json`. Most existing tests assert English copy, so they keep running against `en`.

Not covered by the catalogs yet: error messages returned by the API (for example "Sneaker not found") and the validation messages in `packages/shared`. They are English-only and shown as-is.
