import { afterEach, describe, expect, test } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { createJsonResponse, installFetchMock } from '@/test/mocks/api';
import { MoveToCollectionForm } from './move-to-collection-form';

afterEach(() => {
  cleanup();
});

function renderForm(defaultSize: number | null) {
  installFetchMock({ locations: () => createJsonResponse({ locations: [] }) });

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MoveToCollectionForm defaultSize={defaultSize} onSubmit={async () => {}} />
    </QueryClientProvider>,
  );
}

describe('MoveToCollectionForm', () => {
  test('starts with the grail size', () => {
    renderForm(10.5);

    expect((screen.getByLabelText('Size') as HTMLInputElement).value).toBe('10.5');
  });

  test('leaves the size empty when the grail has none', () => {
    renderForm(null);

    expect((screen.getByLabelText('Size') as HTMLInputElement).value).toBe('');
  });
});
