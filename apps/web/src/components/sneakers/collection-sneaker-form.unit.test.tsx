import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CollectionSneakerForm } from '@/components/sneakers/collection-sneaker-form';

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
  props: { showManualMarketValue?: boolean; manualMarketValue?: number | null } = {},
) {
  return render(
    <CollectionSneakerForm
      summary={summary}
      submitLabel="Save changes"
      showManualMarketValue={props.showManualMarketValue}
      defaultValues={{
        size: 12,
        condition: 'deadstock',
        manualMarketValue: props.manualMarketValue,
      }}
      onSubmit={onSubmit}
    />,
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
