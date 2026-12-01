import { useEffect } from 'react';
import {
  SNEAKER_PAIR_BACK_PATH,
  SNEAKER_PAIR_FAVICON_TRANSFORM,
  SNEAKER_PAIR_FRONT_PATH,
} from '@/components/layout/sneaker-pair-art';

/** The favicon artwork in a given fill colour. Same drawing as public/favicon.svg. */
export function buildFaviconSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="${SNEAKER_PAIR_FAVICON_TRANSFORM}" fill="${color}"><path d="${SNEAKER_PAIR_BACK_PATH}"/><path d="${SNEAKER_PAIR_FRONT_PATH}"/></g></svg>`;
}

function syncFavicon(styles: CSSStyleDeclaration) {
  const link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  // `--brand` is the accent meant for dark surfaces, so it stays visible on dark tab bars.
  const color = styles.getPropertyValue('--brand').trim();
  if (!link || !color) return;

  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(buildFaviconSvg(color))}`;
}

/** The installed app's title bar and the mobile browser bar match the header (`--chrome`). */
function syncThemeColor(styles: CSSStyleDeclaration) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const color = styles.getPropertyValue('--chrome').trim();
  if (!meta || !color) return;

  meta.content = color;
}

function syncThemeAssets() {
  const styles = getComputedStyle(document.documentElement);
  syncFavicon(styles);
  syncThemeColor(styles);
}

/**
 * Keeps the browser tab icon in the active colorway's brand colour, and the `theme-color` meta tag
 * in its chrome colour. Neither can read the page's CSS, so this watches the `data-theme`
 * attribute that next-themes sets and rewrites them. public/favicon.svg (default orange) and the
 * static `theme-color` in index.html stay as the fallback until this runs.
 */
export function ThemeFavicon() {
  useEffect(() => {
    syncThemeAssets();

    const observer = new MutationObserver(syncThemeAssets);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
