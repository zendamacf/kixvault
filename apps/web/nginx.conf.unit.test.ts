import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const nginxConfig = readFileSync(path.join(import.meta.dir, 'nginx.conf'), 'utf8');

describe('nginx.conf security headers', () => {
  test('sets standard security headers on all responses', () => {
    expect(nginxConfig).toContain('X-Content-Type-Options "nosniff"');
    expect(nginxConfig).toContain('Referrer-Policy "strict-origin-when-cross-origin"');
    expect(nginxConfig).toContain('X-Frame-Options "SAMEORIGIN"');
    expect(nginxConfig).toContain('Permissions-Policy');
    expect(nginxConfig).toContain('Content-Security-Policy');
    expect(nginxConfig).toContain("connect-src 'self' https://*.ingest.de.sentry.io");
  });
});

describe('nginx.conf caching', () => {
  test('keeps security headers when a location sets its own cache policy', () => {
    // add_header inside a location would drop the server-level headers.
    const locationBlocks = nginxConfig.match(/^\s*location[^{]*\{[^}]*\}/gm) ?? [];
    expect(locationBlocks.length).toBeGreaterThan(0);
    for (const block of locationBlocks) {
      expect(block).not.toContain('add_header');
    }
    expect(nginxConfig).toContain('add_header Cache-Control $cache_control;');
    // With "always", a 404 under /assets/ would be cached for a year.
    expect(nginxConfig).not.toContain('add_header Cache-Control $cache_control always');
  });

  test('revalidates index.html and the files a new deploy must replace', () => {
    expect(nginxConfig).toContain('set $cache_control "no-cache";');
    expect(nginxConfig).toContain('location ~ ^/(sw\\.js|workbox-[^/]+\\.js|runtime-config\\.js)$');
  });

  test('serves the manifest with its own type and never falls back to index.html', () => {
    expect(nginxConfig).toContain('location = /manifest.webmanifest');
    expect(nginxConfig).toContain('default_type application/manifest+json;');
  });

  test('caches hashed build assets for a year', () => {
    expect(nginxConfig).toContain('location /assets/');
    expect(nginxConfig).toContain('public, max-age=31536000, immutable');
  });
});
