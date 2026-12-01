import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Switch } from './switch';

afterEach(() => {
  cleanup();
});

describe('Switch', () => {
  test('is a labelled switch that reports changes', () => {
    const onCheckedChange = mock((_checked: boolean) => {});
    render(
      <Switch aria-label="Wear reminders" checked={false} onCheckedChange={onCheckedChange} />,
    );

    const control = screen.getByRole('switch', { name: 'Wear reminders' });
    expect(control.getAttribute('aria-checked')).toBe('false');

    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
