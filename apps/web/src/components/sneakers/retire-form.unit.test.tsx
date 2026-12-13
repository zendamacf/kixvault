import { afterEach, describe, expect, mock, test } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createJsonResponse } from '@/test/mocks/api';
import { RetireForm } from './retire-form';

afterEach(() => {
  cleanup();
});

const SNEAKER_ID = '11111111-1111-4111-8111-111111111111';

function installFetch(status = 200) {
  const bodies: unknown[] = [];
  const fetchMock = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);

    if (request.url.endsWith(`/api/sneakers/${SNEAKER_ID}/retire`)) {
      bodies.push(await request.json());

      return status === 200
        ? createJsonResponse({ sneaker: { id: SNEAKER_ID } })
        : createJsonResponse({ error: 'Sneaker is already retired' }, status);
    }

    return createJsonResponse({});
  });
  globalThis.fetch = fetchMock as unknown as typeof fetch;
  return bodies;
}

function renderForm(
  props: { onBack?: () => void; onRetired?: () => void; isReplica?: boolean } = {},
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  render(
    <QueryClientProvider client={queryClient}>
      <RetireForm
        sneakerId={SNEAKER_ID}
        label="Nike Dunk Low"
        isReplica={props.isReplica}
        onBack={props.onBack ?? (() => {})}
        onRetired={props.onRetired ?? (() => {})}
      />
    </QueryClientProvider>,
  );
}

describe('RetireForm', () => {
  test('offers every departure type, with sold selected first', () => {
    renderForm();

    const labels = screen.getAllByRole('radio').map((radio) => radio.parentElement?.textContent);

    expect(labels).toEqual(['Sold', 'Donated', 'Gifted', 'Traded', 'Lost', 'Other']);
    expect((screen.getByLabelText('Sold') as HTMLInputElement).checked).toBe(true);
  });

  test('asks for a sale price only when the pair was sold or traded', () => {
    renderForm();

    expect(screen.getByLabelText('Sale price (USD)')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Traded'));
    expect(screen.getByLabelText('Trade value, USD (optional)')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Gifted'));
    expect(screen.queryByLabelText('Sale price (USD)')).toBeNull();
    expect(screen.queryByLabelText('Trade value, USD (optional)')).toBeNull();

    fireEvent.click(screen.getByLabelText('Donated'));
    expect(screen.queryByLabelText('Sale price (USD)')).toBeNull();
  });

  test('blocks a sold pair without a sale price and sends nothing', async () => {
    const bodies = installFetch();
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Retire pair' }));

    expect(await screen.findByText('Enter the sale price.')).toBeTruthy();
    expect(bodies).toEqual([]);
  });

  test('retires a sold pair with its price and notes', async () => {
    const bodies = installFetch();
    const onRetired = mock(() => {});
    renderForm({ onRetired });

    fireEvent.change(screen.getByLabelText('Sale price (USD)'), { target: { value: '250' } });
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-03-01' } });
    fireEvent.change(screen.getByLabelText('Notes (optional)'), { target: { value: 'eBay' } });
    fireEvent.click(screen.getByRole('button', { name: 'Retire pair' }));

    await waitFor(() => expect(onRetired).toHaveBeenCalled());
    expect(bodies).toEqual([
      { departureType: 'sold', departedOn: '2026-03-01', salePrice: 250, notes: 'eBay' },
    ]);
  });

  test('retires a gifted pair without a price', async () => {
    const bodies = installFetch();
    const onRetired = mock(() => {});
    renderForm({ onRetired });

    fireEvent.click(screen.getByLabelText('Sold'));
    fireEvent.change(screen.getByLabelText('Sale price (USD)'), { target: { value: '99' } });
    fireEvent.click(screen.getByLabelText('Gifted'));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-03-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Retire pair' }));

    await waitFor(() => expect(onRetired).toHaveBeenCalled());
    expect(bodies).toEqual([{ departureType: 'gifted', departedOn: '2026-03-01' }]);
  });

  test('shows the API error and stays open when retiring fails', async () => {
    installFetch(409);
    const onRetired = mock(() => {});
    renderForm({ onRetired });

    fireEvent.click(screen.getByLabelText('Gifted'));
    fireEvent.click(screen.getByRole('button', { name: 'Retire pair' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Sneaker is already retired');
    expect(onRetired).not.toHaveBeenCalled();
  });

  test('goes back without sending anything', () => {
    const bodies = installFetch();
    const onBack = mock(() => {});
    renderForm({ onBack });

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(onBack).toHaveBeenCalled();
    expect(bodies).toEqual([]);
  });

  test('shows sold and traded for a rep but turns them off and says why', () => {
    renderForm({ isReplica: true });

    const reason = screen.getByText("Reps can't be marked as sold or traded.");

    for (const name of ['Sold', 'Traded']) {
      const radio = screen.getByLabelText(name) as HTMLInputElement;
      expect(radio.disabled).toBe(true);
      expect(radio.getAttribute('aria-describedby')).toBe(reason.id);
    }

    for (const name of ['Donated', 'Gifted', 'Lost', 'Other']) {
      const radio = screen.getByLabelText(name) as HTMLInputElement;
      expect(radio.disabled).toBe(false);
      expect(radio.getAttribute('aria-describedby')).toBeNull();
    }
  });

  test('starts a rep on gifted and asks for no sale price', () => {
    renderForm({ isReplica: true });

    expect((screen.getByLabelText('Gifted') as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByLabelText('Sale price (USD)')).toBeNull();
  });

  test('turns nothing off and shows no reason for a pair that is not a rep', () => {
    renderForm();

    expect(screen.queryByText("Reps can't be marked as sold or traded.")).toBeNull();
    expect(
      screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).disabled),
    ).toBe(true);
  });
});
