import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render } from '@testing-library/react';
import { useCountUp } from '@/lib/use-count-up';

function Figure({ id, value }: { id: string; value: number }) {
  return <p>{Math.round(useCountUp(value, id))}</p>;
}

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

describe('useCountUp', () => {
  it('shows the value at once when the user prefers reduced motion', () => {
    window.matchMedia = ((query: string) => ({
      matches: !query.includes('no-preference'),
    })) as unknown as typeof window.matchMedia;

    const { getByText } = render(<Figure id="reduced" value={1363} />);

    expect(getByText('1363')).toBeTruthy();
  });

  it('starts from zero and settles on the value when motion is allowed', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('no-preference'),
    })) as unknown as typeof window.matchMedia;

    const { getByText, findByText } = render(<Figure id="allowed" value={500} />);

    expect(getByText('0')).toBeTruthy();
    expect(await findByText('500')).toBeTruthy();
  });

  it('does not replay for an id it has already counted', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('no-preference'),
    })) as unknown as typeof window.matchMedia;

    const first = render(<Figure id="replay" value={40} />);
    await first.findByText('40');
    first.unmount();

    const second = render(<Figure id="replay" value={40} />);

    expect(second.getByText('40')).toBeTruthy();
  });
});
