import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { loadMilestones, type MilestoneResult, saveMilestones } from '@/lib/milestones';
import { statsQueryOptions } from '@/lib/queries';
import { useMilestones } from '@/lib/use-milestones';

type Announce = (result: MilestoneResult, currentValue: number | null) => void;

const makeAnnounce = () => mock<Announce>(() => {});

function Probe({ announce }: { announce: Announce }) {
  useMilestones('user-1', announce);

  return null;
}

function renderWithStats(count: number, totalMarketValue: number | null, announce: Announce) {
  const client = new QueryClient();

  client.setQueryData(statsQueryOptions.queryKey, {
    stats: { count, totalMarketValue },
  } as never);

  return render(
    <QueryClientProvider client={client}>
      <Probe announce={announce} />
    </QueryClientProvider>,
  );
}

describe('useMilestones', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('learns a first visit silently and stores where the user is', () => {
    const announce = makeAnnounce();

    renderWithStats(12, 1_500, announce);

    expect(loadMilestones('user-1')).toEqual({ pairs: 10, value: 1_000 });
    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce.mock.calls[0]).toEqual([
      { record: { pairs: 10, value: 1_000 }, pairs: null, value: null },
      1_500,
    ]);
  });

  it('announces a milestone once, then stays quiet on the next visit', () => {
    saveMilestones('user-1', { pairs: 0, value: 0 });
    const first = makeAnnounce();

    renderWithStats(10, 0, first);

    expect(first.mock.calls[0]?.[0]).toMatchObject({ pairs: 10 });
    expect(loadMilestones('user-1')).toEqual({ pairs: 10, value: 0 });
    cleanup();

    const second = makeAnnounce();

    renderWithStats(10, 0, second);

    expect(second.mock.calls[0]?.[0]).toMatchObject({ pairs: null, value: null });
  });
});
