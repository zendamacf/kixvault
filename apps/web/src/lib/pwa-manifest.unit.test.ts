import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PWA_CHROME_COLOR, pwaManifest } from './pwa-manifest';

const webRoot = path.join(import.meta.dir, '../..');
const read = (file: string) => readFileSync(path.join(webRoot, file), 'utf8');

describe('pwaManifest', () => {
  test('has the fields browsers need to offer install', () => {
    expect(pwaManifest.name).toBe('KixVault');
    expect(pwaManifest.short_name).toBe('KixVault');
    expect(pwaManifest.start_url).toBe('/');
    expect(pwaManifest.display).toBe('standalone');
    expect(pwaManifest.theme_color).toBe(PWA_CHROME_COLOR);
    expect(pwaManifest.background_color).toBe(PWA_CHROME_COLOR);
  });

  test('has 192 and 512 icons and a maskable icon', () => {
    const icons = pwaManifest.icons ?? [];

    expect(icons.map((icon) => icon.sizes)).toContain('192x192');
    expect(icons.map((icon) => icon.sizes)).toContain('512x512');
    expect(icons.some((icon) => icon.purpose === 'maskable')).toBe(true);
  });

  test('every icon file exists in public/', () => {
    for (const icon of pwaManifest.icons ?? []) {
      expect(existsSync(path.join(webRoot, 'public', icon.src))).toBe(true);
    }
    expect(existsSync(path.join(webRoot, 'public', 'apple-touch-icon-180x180.png'))).toBe(true);
  });

  test('uses the same chrome colour as index.html and the icon generator', () => {
    expect(read('index.html')).toContain(
      `<meta name="theme-color" content="${PWA_CHROME_COLOR}" />`,
    );
    expect(read('pwa-assets.config.ts')).toContain(`'${PWA_CHROME_COLOR}'`);
  });
});
