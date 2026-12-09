import { afterEach, describe, expect, mock, test } from 'bun:test';
import type { CreateWishlistItemInput } from '@kixvault/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WishlistManualForm } from './wishlist-manual-form';

afterEach(() => {
  cleanup();
});

describe('WishlistManualForm', () => {
  test('renders manual grail fields', () => {
    render(<WishlistManualForm submitLabel="Save grail" onSubmit={async () => {}} />);

    expect(screen.getByLabelText('Brand')).toBeTruthy();
    expect(screen.getByLabelText('Model')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save grail' })).toBeTruthy();
  });

  test('sends the size as a number', async () => {
    const onSubmit = mock(async (_values: CreateWishlistItemInput) => {});
    render(<WishlistManualForm submitLabel="Save grail" onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText('Brand'), { target: { value: 'Nike' } });
    fireEvent.change(screen.getByLabelText('Model'), { target: { value: 'Dunk Low' } });
    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '10.5' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save grail' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ targetSize: 10.5 });
  });

  test('sends a null size when the size is cleared', async () => {
    const onSubmit = mock(async (_values: CreateWishlistItemInput) => {});
    render(
      <WishlistManualForm
        submitLabel="Save grail"
        defaultValues={{ brand: 'Nike', model: 'Dunk Low', targetSize: 10 }}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByLabelText('Size'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save grail' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ targetSize: null });
  });
});
