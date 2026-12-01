import type { ManifestOptions } from 'vite-plugin-pwa';

/** Dark chrome colour of the header (`--chrome` in the default theme). Same as pwa-assets.config.ts. */
export const PWA_CHROME_COLOR = '#121317';

/**
 * The web app manifest. Icons are made by `bun run pwa:icons` (see pwa-assets.config.ts).
 * The installed icon always uses the default orange, because manifest icons cannot follow the
 * active colorway.
 */
export const pwaManifest: Partial<ManifestOptions> = {
  id: '/',
  name: 'KixVault',
  short_name: 'KixVault',
  description: 'KixVault helps sneaker collectors track pairs, spend, and condition in one place.',
  lang: 'en',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: PWA_CHROME_COLOR,
  background_color: PWA_CHROME_COLOR,
  icons: [
    { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    {
      src: 'maskable-icon-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};
