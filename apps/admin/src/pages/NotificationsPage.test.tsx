import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePushNotifications } from '../hooks/usePushNotifications';
import {
  deleteNotificationHistory,
  listNotificationHistory,
  sendCustomNotification,
} from '../lib/helios';
import type { NotificationRecord } from '../lib/helios';
import NotificationsPage from './NotificationsPage';

vi.mock('../hooks/usePushNotifications', () => ({ usePushNotifications: vi.fn() }));

vi.mock('../lib/helios', () => ({
  deleteNotificationHistory: vi.fn(),
  formatDate: vi.fn(() => 'now'),
  listNotificationHistory: vi.fn(),
  sendCustomNotification: vi.fn(),
  sendTestNotification: vi.fn(),
}));

const HISTORY: NotificationRecord[] = [
  {
    id: 'n1',
    title: 'Deploy complete',
    body: 'hestia deployed',
    sender: 'hestia',
    created_at: '2026-12-15T10:00:00Z',
  },
];

function hookValue(
  overrides: Partial<ReturnType<typeof usePushNotifications>> = {}
): ReturnType<typeof usePushNotifications> {
  return {
    permission: 'granted',
    subscribed: true,
    subscriptions: [
      {
        id: 's1',
        endpoint: 'https://example.com/push',
        created_at: '2026-12-15T10:00:00Z',
        user_agent: 'test-agent',
      },
    ],
    loading: false,
    busy: false,
    error: null,
    enable: vi.fn(),
    disable: vi.fn(),
    remove: vi.fn(),
    refresh: vi.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  vi.mocked(usePushNotifications).mockReturnValue(hookValue());
  vi.mocked(listNotificationHistory).mockResolvedValue(HISTORY);
  vi.mocked(sendCustomNotification).mockResolvedValue({
    sent: 1,
    failed: 0,
    results: [],
    notification: HISTORY[0],
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderPage() {
  render(
    <MemoryRouter>
      <NotificationsPage />
    </MemoryRouter>
  );
}

describe('NotificationsPage', () => {
  it('renders the send tab and related link', () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Your notifications' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'System alerts' }).getAttribute('href')).toBe(
      '/alerts'
    );
    expect(screen.getByRole('tab', { name: 'Send' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Send custom notification')).toBeTruthy();
  });

  it('renders notification history', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));

    await screen.findByText('Deploy complete');
    expect(screen.getByText('hestia')).toBeTruthy();
  });

  it('renders registered devices', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Devices' }));

    expect(screen.getByText('Registered devices')).toBeTruthy();
    expect(screen.getByText('https://example.com/push')).toBeTruthy();
  });

  it('sends a custom notification', async () => {
    renderPage();

    fireEvent.change(screen.getByLabelText('Notification title'), {
      target: { value: 'Hi' },
    });
    fireEvent.change(screen.getByLabelText('Notification message'), {
      target: { value: 'Yo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send notification/ }));

    await waitFor(() => {
      expect(sendCustomNotification).toHaveBeenCalledWith('Hi', 'Yo');
    });
  });

  it('removes a registered device', () => {
    const remove = vi.fn();
    vi.mocked(usePushNotifications).mockReturnValue(hookValue({ remove }));

    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'Devices' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));

    expect(remove).toHaveBeenCalledWith('s1');
  });

  it('deletes a notification from history', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'History' }));
    await screen.findByText('Deploy complete');
    fireEvent.click(screen.getByRole('button', { name: /Delete/ }));

    await waitFor(() => {
      expect(deleteNotificationHistory).toHaveBeenCalledWith('n1');
    });
  });
});
