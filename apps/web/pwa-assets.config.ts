import { defineConfig } from '@vite-pwa/assets-generator/config';

/** Dark chrome colour of the header (`--chrome` in the default theme). */
const CHROME_BACKGROUND = '#121317';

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
      resizeOptions: { background: CHROME_BACKGROUND },
    },
    apple: {
      sizes: [180],
      resizeOptions: { background: CHROME_BACKGROUND },
    },
  },
  images: ['public/favicon.svg'],
});
