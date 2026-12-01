import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { Notification } from '@kixvault/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createJsonResponse } from '@/test/mocks/api';
import { NotificationBell } from './notification-bell';

const unread: Notification = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'welcome',
  data: {},
  createdAt: new Date().toISOString(),
  readAt: null,
};

let listBody: { notifications: Notification[]; unreadCount: number };
let posts: string[];

beforeEach(() => {
  listBody = { notifications: [unread], unreadCount: 1 };
  posts = [];
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const url = new URL(request.url);

    if (request.method === 'POST') {
      posts.push(url.pathname);
      return new Response(null, { status: 204 });
    }

    return createJsonResponse(listBody);
  }) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
});

function renderBell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={client}>
      <NotificationBell />
    </QueryClientProvider>,
  );
}

function openMenu(name: RegExp) {
  fireEvent.keyDown(screen.getByRole('button', { name }), { key: 'Enter' });
}

describe('NotificationBell', () => {
  test('shows the unread count in the label and badge', async () => {
    listBody = { notifications: [unread], unreadCount: 12 };
    renderBell();

    const trigger = await screen.findByRole('button', { name: 'Notifications, 12 unread' });
    expect(trigger.textContent).toBe('9+');
  });

  test('has no badge when everything is read', async () => {
    listBody = { notifications: [{ ...unread, readAt: unread.createdAt }], unreadCount: 0 };
    renderBell();

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    expect(screen.getByRole('button', { name: 'Notifications' }).textContent).toBe('');
  });

  test('marks one notification read when it is selected', async () => {
    renderBell();
    await screen.findByRole('button', { name: /1 unread/ });
    openMenu(/1 unread/);

    fireEvent.click(await screen.findByRole('menuitem', { name: /Welcome to KixVault/ }));

    await waitFor(() => expect(posts).toEqual([`/api/notifications/${unread.id}/read`]));
  });

  test('marks all notifications read', async () => {
    renderBell();
    await screen.findByRole('button', { name: /1 unread/ });
    openMenu(/1 unread/);

    fireEvent.click(await screen.findByRole('menuitem', { name: 'Mark all as read' }));

    await waitFor(() => expect(posts).toEqual(['/api/notifications/read-all']));
  });

  test('shows an empty state', async () => {
    listBody = { notifications: [], unreadCount: 0 };
    renderBell();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());
    openMenu(/Notifications/);

    expect(await screen.findByText("You're all caught up.")).toBeTruthy();
  });
});
