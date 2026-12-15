import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import { WishlistPriorityBadge } from '@/components/wishlist/wishlist-priority-badge';

afterEach(cleanup);

function filledBars(container: HTMLElement) {
  const bars = Array.from(container.querySelectorAll<HTMLElement>('span[style]'));

  return bars.filter((bar) => !bar.className.includes('opacity-30')).length;
}

describe('WishlistPriorityBadge', () => {
  test('fills one, two or three bars by priority and names the level', () => {
    const low = render(<WishlistPriorityBadge priority="low" />);
    expect(screen.getByText('Low priority')).toBeTruthy();
    expect(filledBars(low.container)).toBe(1);
    cleanup();

    const medium = render(<WishlistPriorityBadge priority="medium" />);
    expect(filledBars(medium.container)).toBe(2);
    cleanup();

    const high = render(<WishlistPriorityBadge priority="high" />);
    expect(filledBars(high.container)).toBe(3);
  });

  test('gives only the highest priority the accent', () => {
    const high = render(<WishlistPriorityBadge priority="high" />);
    expect(high.container.firstElementChild?.className).toContain('bg-primary');
    cleanup();

    const medium = render(<WishlistPriorityBadge priority="medium" />);
    expect(medium.container.firstElementChild?.className).not.toContain('bg-primary');
  });

  test('keeps the label for assistive tech when compact on phones', () => {
    const { container } = render(<WishlistPriorityBadge priority="high" compactOnPhone />);

    expect(screen.getByText('High priority').className).toContain('max-sm:sr-only');
    expect(container.textContent).toContain('High priority');
  });
});
