import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { CalendarWear } from '@/lib/wears';
import { groupWearsByDay } from '@/lib/wears';
import { WearDayList } from './wear-day-list';

afterEach(() => {
  cleanup();
});

const wear = (id: string, wornOn: string): CalendarWear => ({
  id,
  sneakerId: id,
  wornOn,
  brand: 'Nike',
  model: `Model ${id}`,
  nickname: null,
  colorway: null,
  primaryImage: null,
});

describe('WearDayList', () => {
  test('lists every day of a past month oldest first', () => {
    render(<WearDayList year={2020} month={10} wearsByDay={new Map()} onSelectDay={() => {}} />);

    const buttons = screen.getAllByRole('button');

    expect(buttons).toHaveLength(30);
    expect(buttons[0].getAttribute('aria-label')).toContain('November 1');
    expect(buttons[29].getAttribute('aria-label')).toContain('November 30');
  });

  test('lists nothing for a future month', () => {
    const next = new Date().getFullYear() + 1;

    render(<WearDayList year={next} month={0} wearsByDay={new Map()} onSelectDay={() => {}} />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  test('shows the pair and a count of extras, and selects the day', () => {
    const onSelectDay = mock(() => {});
    const wearsByDay = groupWearsByDay([wear('a', '2020-11-05'), wear('b', '2020-11-05')]);

    render(
      <WearDayList year={2020} month={10} wearsByDay={wearsByDay} onSelectDay={onSelectDay} />,
    );

    expect(screen.getByText('Model a')).toBeTruthy();
    expect(screen.getByText('+1 more pair')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /November 5, 2 wears/ }));

    expect(onSelectDay).toHaveBeenCalledWith('2020-11-05');
  });
});
