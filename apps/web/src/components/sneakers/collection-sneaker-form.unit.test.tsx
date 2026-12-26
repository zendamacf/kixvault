import { afterEach, describe, expect, mock, test } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CollectionSneakerForm } from '@/components/sneakers/collection-sneaker-form';
import { createJsonResponse, installFetchMock } from '@/test/mocks/api';

const closet = { id: '11111111-1111-4111-8111-111111111111', name: 'Closet' };

afterEach(() => {
  cleanup();
});

const summary = {
  imageUrl: null,
  title: 'Nike Air Force 1 Low',
  brand: 'Nike',
  nickname: null,
  colorway: 'Light British Tan',
  sku: 'FQ8713-200',
};

function renderForm(
  onSubmit: (values: unknown) => Promise<void>,
  props: {
    showManualMarketValue?: boolean;
    manualMarketValue?: number | null;
    showReplicaFields?: boolean;
    isReplica?: boolean;
    replicaBatch?: string | null;
    showLocation?: boolean;
    locationId?: string | null;
  } = {},
) {
  installFetchMock({ locations: () => createJsonResponse({ locations: [closet] }) });

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <CollectionSneakerForm
        summary={summary}
        submitLabel="Save changes"
        showManualMarketValue={props.showManualMarketValue}
        showReplicaFields={props.showReplicaFields}
        showLocation={props.showLocation}
        defaultValues={{
          size: 12,
          condition: 'deadstock',
          manualMarketValue: props.manualMarketValue,
          isReplica: props.isReplica,
          replicaBatch: props.replicaBatch,
          locationId: props.locationId,
        }}
        onSubmit={onSubmit}
      />
    </QueryClientProvider>,
  );
}

// Submits the form directly: happy-dom's native step check wrongly rejects values like 170 with
// step 0.01 and blocks a button click, which real browsers accept.
async function submit(onSubmit: ReturnType<typeof mock>) {
  const form = screen.getByRole('button', { name: 'Save changes' }).closest('form');

  if (!form) {
    throw new Error('Form not found');
  }

  fireEvent.submit(form);

  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
}

describe('CollectionSneakerForm manual market value', () => {
  test('is hidden and not sent unless enabled', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit);

    expect(screen.queryByLabelText(/Your market value/)).toBeNull();

    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('manualMarketValue');
  });

  test('sends the entered value in USD', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showManualMarketValue: true });

    fireEvent.change(screen.getByLabelText(/Your market value/), { target: { value: '170' } });
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ manualMarketValue: 170 });
  });

  test('submits on the first try when the field was never set', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showManualMarketValue: true, manualMarketValue: null });

    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ manualMarketValue: null });
  });

  test('sends null when an existing value is cleared', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showManualMarketValue: true, manualMarketValue: 170 });

    const input = screen.getByLabelText(/Your market value/) as HTMLInputElement;
    expect(input.value).toBe('170');

    fireEvent.change(input, { target: { value: '' } });
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ manualMarketValue: null });
  });
});

describe('CollectionSneakerForm rep fields', () => {
  test('are hidden and not sent unless enabled', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit);

    expect(screen.queryByRole('switch', { name: 'This pair is a rep' })).toBeNull();

    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('isReplica');
    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('replicaBatch');
  });

  test('send an authentic pair by default', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showReplicaFields: true });

    expect(screen.queryByLabelText('Batch (optional)')).toBeNull();

    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ isReplica: false });
  });

  test('show the batch once the switch is on and send it', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showReplicaFields: true });

    fireEvent.click(screen.getByRole('switch', { name: 'This pair is a rep' }));
    fireEvent.change(await screen.findByLabelText('Batch (optional)'), {
      target: { value: 'LJR' },
    });
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ isReplica: true, replicaBatch: 'LJR' });
  });

  test('hide the market value field for a rep and do not send it', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, {
      showManualMarketValue: true,
      manualMarketValue: 170,
      showReplicaFields: true,
      isReplica: true,
      replicaBatch: 'PK',
    });

    expect(screen.queryByLabelText(/Your market value/)).toBeNull();
    expect((screen.getByLabelText('Batch (optional)') as HTMLInputElement).value).toBe('PK');

    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('manualMarketValue');
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ isReplica: true, replicaBatch: 'PK' });
  });

  test('hide the batch when a rep is made authentic again', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showReplicaFields: true, isReplica: true, replicaBatch: 'PK' });

    fireEvent.click(screen.getByRole('switch', { name: 'This pair is a rep' }));
    await waitFor(() => expect(screen.queryByLabelText('Batch (optional)')).toBeNull());
    await submit(onSubmit);

    // The API drops the batch of a pair that is not a rep.
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ isReplica: false });
  });
});

describe('CollectionSneakerForm location', () => {
  test('keeps the current location of the pair', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { locationId: closet.id });

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Location' }).textContent).toBe('Closet');
    });
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ locationId: closet.id });
  });

  test('keeps the location when the form is sent before the list loads', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { locationId: closet.id });
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ locationId: closet.id });
  });

  test('sends null when no location is set', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit);
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ locationId: null });
  });

  test('is hidden and not sent for a retired pair', async () => {
    const onSubmit = mock(async (_values: unknown) => {});
    renderForm(onSubmit, { showLocation: false });

    expect(screen.queryByRole('combobox', { name: 'Location' })).toBeNull();
    await submit(onSubmit);

    expect(onSubmit.mock.calls[0]?.[0]).not.toHaveProperty('locationId');
  });
});
