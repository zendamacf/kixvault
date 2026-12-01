import { defineConfig } from '@vite-pwa/assets-generator/config';
import { PWA_CHROME_COLOR } from './src/lib/pwa-manifest';

/**
 * Makes the PWA icons in `public/` from `public/favicon.svg`.
 * Run `bun run pwa:icons` after the favicon artwork changes, then commit the PNG files.
 */
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: {
      sizes: [192, 512],
      favicons: [],
    },
    maskable: {
      sizes: [512],
      resizeOptions: { background: PWA_CHROME_COLOR },
    },
    apple: {
      sizes: [180],
      resizeOptions: { background: PWA_CHROME_COLOR },
    },
  },
  images: ['public/favicon.svg'],
});
