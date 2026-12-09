import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { LogoMark } from './logo-mark';
import { SNEAKER_PAIR_BACK_PATH, SNEAKER_PAIR_FRONT_PATH } from './sneaker-pair-art';

afterEach(() => {
  cleanup();
});

describe('LogoMark', () => {
  test('is decorative and draws the logo without the wordmark', () => {
    const { container } = render(<LogoMark />);
    const svg = container.querySelector('svg');
    const paths = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d'));

    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(paths).toEqual([SNEAKER_PAIR_BACK_PATH, SNEAKER_PAIR_FRONT_PATH]);
    expect(container.querySelector('text')).toBeNull();
  });
});
