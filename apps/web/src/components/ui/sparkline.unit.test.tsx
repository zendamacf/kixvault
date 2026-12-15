import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { MiniBars, Sparkline } from '@/components/ui/sparkline';

afterEach(cleanup);

describe('Sparkline', () => {
  test('draws nothing for fewer than two points', () => {
    const { container } = render(<Sparkline values={[5]} />);

    expect(container.querySelector('svg')).toBeNull();
  });

  test('draws a decorative line and fill', () => {
    const { container } = render(<Sparkline values={[1, 3, 2]} />);

    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelectorAll('path')).toHaveLength(2);
  });
});

describe('MiniBars', () => {
  test('draws one bar per value, scaled to the largest', () => {
    const { container } = render(<MiniBars values={[2, 4]} />);
    const bars = Array.from(
      container.firstElementChild?.firstElementChild?.children ?? [],
    ) as HTMLElement[];

    expect(bars).toHaveLength(2);
    expect(bars[1]?.style.height).toBe('100%');
    expect(bars[0]?.style.height).toBe('50%');
  });

  test('puts a label under each bar when given', () => {
    const { container } = render(<MiniBars values={[2, 4]} labels={['J', 'F']} />);

    expect(container.textContent).toBe('JF');
  });

  test('has no labels row without labels', () => {
    const { container } = render(<MiniBars values={[2, 4]} />);

    expect(container.textContent).toBe('');
  });
});
