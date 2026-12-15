import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_THEME, THEME_IDS, THEMES } from './themes';

const css = readFileSync(join(import.meta.dir, '../../index.css'), 'utf8');

/** Reads `--name: hsl(h s% l%)` from a token block as sRGB channels in 0..1. */
function hslToken(block: string, name: string): [number, number, number] {
  const match = block.match(new RegExp(`--${name}:\\s*hsl\\(([\\d.]+) ([\\d.]+)% ([\\d.]+)%\\)`));

  if (!match) {
    throw new Error(`--${name} is not an hsl() token`);
  }

  const hue = Number(match[1]);
  const saturation = Number(match[2]) / 100;
  const lightness = Number(match[3]) / 100;
  const chroma = saturation * Math.min(lightness, 1 - lightness);
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12;

    return lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };

  return [channel(0), channel(8), channel(4)];
}

function luminance([r, g, b]: [number, number, number]): number {
  const linear = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [x, y] = [luminance(a), luminance(b)];

  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('themes', () => {
  test('ids are unique and include the default', () => {
    expect(new Set(THEME_IDS).size).toBe(THEMES.length);
    expect(THEME_IDS).toContain(DEFAULT_THEME);
  });

  test('every theme has a light and a dark token block with the matching color-scheme', () => {
    for (const theme of THEMES) {
      const light = css.match(
        new RegExp(`(?:^|\\n|, ?)\\[data-theme="${theme.id}"\\]\\s*\\{([^}]*)\\}`),
      )?.[1];
      const dark = css.match(
        new RegExp(`\\.dark\\[data-theme="${theme.id}"\\]\\s*\\{([^}]*)\\}`),
      )?.[1];
      expect(light, `${theme.id} light`).toContain('color-scheme: light;');
      expect(dark, `${theme.id} dark`).toContain('color-scheme: dark;');
    }
  });

  test('the accent and its foreground meet 4.5:1 in every colorway and mode', () => {
    // The pair sits on buttons and chips with small text, so it needs normal-text contrast.
    const failures: string[] = [];

    for (const theme of THEMES) {
      for (const selector of [`[data-theme="${theme.id}"]`, `.dark[data-theme="${theme.id}"]`]) {
        const block =
          css.match(new RegExp(`${selector.replace(/[.[\]]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ??
          '';
        const primary = hslToken(block, 'primary');
        const foreground = hslToken(block, 'primary-foreground');
        const ratio = contrast(primary, foreground);

        if (ratio < 4.5) {
          failures.push(`${selector} ${ratio.toFixed(2)}`);
        }
      }
    }

    expect(failures).toEqual([]);
  });

  test('the dark variant keys off the dark class', () => {
    expect(css).toMatch(/@custom-variant dark \(&:is\(\.dark \*\)\);/);
  });
});
