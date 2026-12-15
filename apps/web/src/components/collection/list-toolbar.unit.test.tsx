import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ListToolbar } from './list-toolbar';

afterEach(() => {
  cleanup();
});

function renderToolbar(props: Partial<Parameters<typeof ListToolbar>[0]> = {}) {
  return render(
    <ListToolbar
      idPrefix="test"
      searchLabel="Search things"
      searchPlaceholder="Search"
      search=""
      onSearchChange={() => {}}
      sort={{
        label: 'Sort things',
        value: 'a',
        options: [{ value: 'a', label: 'A' }],
        onChange: () => {},
      }}
      view="grid"
      onViewChange={() => {}}
      countLabel="3 of 9 pairs"
      canReset={false}
      onReset={() => {}}
      {...props}
    />,
  );
}

describe('ListToolbar', () => {
  test('shows the count and keeps Reset in place but disabled when nothing changed', () => {
    renderToolbar();

    expect(screen.getByText('3 of 9 pairs')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  test('reports search, reset and view changes', () => {
    const onSearchChange = mock(() => {});
    const onReset = mock(() => {});
    const onViewChange = mock(() => {});
    renderToolbar({ canReset: true, onSearchChange, onReset, onViewChange });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search things' }), {
      target: { value: 'dunk' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    fireEvent.click(screen.getByRole('radio', { name: 'List' }));

    expect(onSearchChange).toHaveBeenCalledWith('dunk');
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(onViewChange).toHaveBeenCalledWith('list');
  });
});
