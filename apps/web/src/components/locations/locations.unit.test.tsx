import { afterEach, describe, expect, mock, test } from 'bun:test';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createJsonResponse, installFetchMock } from '@/test/mocks/api';
import { LocationField } from './location-field';
import { LocationSettings } from './location-settings';

const closet = { id: '11111111-1111-4111-8111-111111111111', name: 'Closet' };
const garage = { id: '22222222-2222-4222-8222-222222222222', name: 'Garage' };

afterEach(() => {
  cleanup();
});

function renderWithClient(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

/** A small in-memory version of the locations API. */
function installLocationsApi(initial: { id: string; name: string }[]) {
  let locations = [...initial];

  installFetchMock({
    locations: async (url, request) => {
      const id = url.pathname.split('/')[3];

      if (request.method === 'POST') {
        const { name } = (await request.json()) as { name: string };

        if (locations.some((location) => location.name === name)) {
          return createJsonResponse({ error: 'You already have a location with this name' }, 409);
        }

        locations = [...locations, { ...garage, name }];
        return createJsonResponse({ location: { ...garage, name } }, 201);
      }

      if (request.method === 'PATCH') {
        const { name } = (await request.json()) as { name: string };
        locations = locations.map((location) =>
          location.id === id ? { ...location, name } : location,
        );
        return createJsonResponse({ location: { id, name } });
      }

      if (request.method === 'DELETE') {
        locations = locations.filter((location) => location.id !== id);
        return createJsonResponse({ success: true });
      }

      return createJsonResponse({ locations });
    },
  });
}

describe('LocationField', () => {
  test('shows the current location', async () => {
    installLocationsApi([closet]);
    renderWithClient(<LocationField value={closet.id} onChange={() => {}} />);

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: 'Location' }).textContent).toBe('Closet');
    });
  });

  test('adds a location and selects it without submitting the form around it', async () => {
    installLocationsApi([closet]);
    const onChange = mock((_id: string | null) => {});
    const onSubmit = mock(() => {});
    renderWithClient(
      <form onSubmit={onSubmit}>
        <LocationField value={null} onChange={onChange} />
      </form>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add a location' }));
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: ' Garage ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add location' }));

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(garage.id));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('keeps the dialog open and shows the error for a duplicate name', async () => {
    installLocationsApi([closet]);
    const onChange = mock((_id: string | null) => {});
    renderWithClient(<LocationField value={null} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Add a location' }));
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Closet' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add location' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'You already have a location with this name',
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('LocationSettings', () => {
  test('explains the empty list', async () => {
    installLocationsApi([]);
    renderWithClient(<LocationSettings />);

    expect(await screen.findByText('You have no locations yet.')).toBeTruthy();
  });

  test('renames a location', async () => {
    installLocationsApi([closet]);
    renderWithClient(<LocationSettings />);

    fireEvent.click(await screen.findByRole('button', { name: 'Rename Closet' }));
    const input = (await screen.findByLabelText('Name')) as HTMLInputElement;
    expect(input.value).toBe('Closet');

    fireEvent.change(input, { target: { value: 'Hall closet' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }));

    expect(await screen.findByText('Hall closet')).toBeTruthy();
  });

  test('deletes a location after a confirmation', async () => {
    installLocationsApi([closet]);
    renderWithClient(<LocationSettings />);

    fireEvent.click(await screen.findByRole('button', { name: 'Delete Closet' }));
    expect(screen.getByText('Closet')).toBeTruthy();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete location' }));

    expect(await screen.findByText('You have no locations yet.')).toBeTruthy();
  });
});
