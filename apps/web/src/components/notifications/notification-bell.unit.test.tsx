import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';
import type { Notification } from '@kixvault/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ComponentProps, forwardRef } from 'react';
import { createJsonResponse } from '@/test/mocks/api';

mock.module('@tanstack/react-router', () => ({
  Link: forwardRef<
    HTMLAnchorElement,
    ComponentProps<'a'> & { to: string; params?: Record<string, string> }
  >(({ to, params, ...props }, ref) => (
    <a
      ref={ref}
      href={to
        .replace('$sneakerId', params?.sneakerId ?? '')
        .replace('$month', params?.month ?? '')}
      {...props}
    />
  )),
}));

const { NotificationBell } = await import('./notification-bell');

const PAIR_ONE = '22222222-2222-4222-8222-222222222222';
const PAIR_TWO = '33333333-3333-4333-8333-333333333333';

const unread: Notification = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'welcome',
  data: {},
  images: [],
  createdAt: new Date().toISOString(),
  readAt: null,
};

let listBody: { notifications: Notification[]; unreadCount: number };
let posts: string[];
let sneakersBody: Array<Record<string, unknown>>;

beforeEach(() => {
  listBody = { notifications: [unread], unreadCount: 1 };
  posts = [];
  sneakersBody = [];
  globalThis.fetch = mock(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : new Request(input, init);
    const url = new URL(request.url);

    if (request.method === 'POST') {
      posts.push(url.pathname);
      return new Response(null, { status: 204 });
    }

    if (url.pathname === '/api/sneakers') {
      return createJsonResponse({ sneakers: sneakersBody });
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

  test('links a single wear reminder to its pair and shows its image', async () => {
    listBody = {
      notifications: [
        {
          ...unread,
          type: 'wear_reminder',
          data: { sneakerId: PAIR_ONE, label: 'Nike Dunk Low', lastWornOn: null },
          images: [{ sneakerId: PAIR_ONE, url: 'https://images.example.com/dunk.png' }],
        },
      ],
      unreadCount: 1,
    };
    const { baseElement } = renderBell();
    await screen.findByRole('button', { name: /1 unread/ });
    openMenu(/1 unread/);

    const item = await screen.findByRole('menuitem', { name: /Time to wear your Nike Dunk Low/ });
    expect(item.getAttribute('href')).toBe(`/sneakers/${PAIR_ONE}`);
    expect(item.textContent).toContain('You have not worn this pair yet.');
    expect(baseElement.querySelector('img')?.getAttribute('src')).toBe(
      'https://images.example.com/dunk.png',
    );

    fireEvent.click(item);
    await waitFor(() => expect(posts).toEqual([`/api/notifications/${unread.id}/read`]));
  });

  test('opens the bundled pairs in a dialog', async () => {
    listBody = {
      notifications: [
        {
          ...unread,
          type: 'wear_reminder_bundle',
          data: { sneakerIds: [PAIR_ONE, PAIR_TWO] },
          images: [],
        },
      ],
      unreadCount: 1,
    };
    sneakersBody = [
      {
        id: PAIR_TWO,
        brand: 'Adidas',
        model: 'Samba',
        nickname: null,
        colorway: null,
        size: '10',
        primaryImage: null,
        lastWornOn: '2026-01-15',
      },
    ];
    renderBell();
    await screen.findByRole('button', { name: /1 unread/ });
    openMenu(/1 unread/);

    const item = await screen.findByRole('menuitem', { name: /2 pairs need some wear/ });
    expect(item.textContent).toContain('+1');
    fireEvent.click(item);

    const dialog = await screen.findByRole('dialog', { name: 'Pairs to wear' });
    const link = await screen.findByRole('link', { name: /Adidas Samba/ });
    expect(dialog.contains(link)).toBe(true);
    expect(link.getAttribute('href')).toBe(`/sneakers/${PAIR_TWO}`);
    // The first pair is no longer active, so it is not listed.
    expect(screen.queryAllByRole('link')).toHaveLength(1);
    await waitFor(() => expect(posts).toEqual([`/api/notifications/${unread.id}/read`]));
  });

  test('links a monthly summary to its page', async () => {
    listBody = {
      notifications: [{ ...unread, type: 'monthly_summary', data: { month: '2026-11' } }],
      unreadCount: 1,
    };
    renderBell();
    await screen.findByRole('button', { name: /1 unread/ });
    openMenu(/1 unread/);

    const item = await screen.findByRole('menuitem', { name: /Your November recap/ });
    expect(item.getAttribute('href')).toBe('/summaries/2026-11');
  });
});
