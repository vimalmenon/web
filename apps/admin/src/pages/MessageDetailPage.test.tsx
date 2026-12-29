import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useHeliosData } from '../context/HeliosDataContext';
import type { Message } from '../lib/types';
import { MessageDetailPage } from './MessageDetailPage';
import { BreadcrumbProvider } from '../context/BreadcrumbContext';
import { Breadcrumbs } from '../components/Breadcrumbs';

vi.mock('../context/HeliosDataContext', () => ({ useHeliosData: vi.fn() }));

const MSG: Message = {
  id: 'm1',
  name: 'Jane',
  email: 'jane@x.com',
  subject: 'Hello',
  message: 'body',
  read: false,
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
};

const READ_MSG: Message = { ...MSG, read: true };

function mockCtx(messages: Message[], msgLoading = false) {
  return {
    messages,
    msgLoading,
    msgError: null,
    unreadCount: 0,
    fetchMessages: vi.fn(),
    markRead: vi.fn(),
    deleteMessage: vi.fn(),
    leads: [],
    leadLoading: false,
    leadError: null,
    leadDetail: null,
    detailLoading: false,
    fetchLeads: vi.fn(),
    fetchLeadDetail: vi.fn(),
    updateState: vi.fn(),
    hotCount: 0,
    warmCount: 0,
  };
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/work/messages/m1']}>
      <BreadcrumbProvider>
        <Breadcrumbs />
        <Routes>
          <Route path="/work/messages/:messageId" element={<MessageDetailPage />} />
        </Routes>
      </BreadcrumbProvider>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('MessageDetailPage', () => {
  it('renders an unread message and related links', () => {
    vi.mocked(useHeliosData).mockReturnValue(mockCtx([MSG]));

    renderPage();

    expect(screen.getAllByText('Hello').length).toBeGreaterThan(0);
    expect(screen.getByText('Unread')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Messages' }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: 'Leads' }).getAttribute('href')).toBe('/leads');
    expect(screen.getByRole('button', { name: /Mark Read/ })).toBeTruthy();
  });

  it('marks an unread message as read', () => {
    const markRead = vi.fn();
    vi.mocked(useHeliosData).mockReturnValue({ ...mockCtx([MSG]), markRead });

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Mark Read/ }));

    expect(markRead).toHaveBeenCalledWith('m1');
  });

  it('renders a read message without the mark-read button', () => {
    vi.mocked(useHeliosData).mockReturnValue(mockCtx([READ_MSG]));

    renderPage();

    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.queryByText('Mark Read')).toBeNull();
  });

  it('renders the not-found state', () => {
    vi.mocked(useHeliosData).mockReturnValue(mockCtx([]));

    renderPage();

    expect(screen.getByText('Message not found')).toBeTruthy();
  });

  it('renders the loading state', () => {
    vi.mocked(useHeliosData).mockReturnValue(mockCtx([], true));

    renderPage();

    expect(screen.getByText('Loading message…')).toBeTruthy();
  });

  it('deletes a message after confirmation', () => {
    const deleteMessage = vi.fn();
    vi.mocked(useHeliosData).mockReturnValue({ ...mockCtx([MSG]), deleteMessage });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Delete/ }));

    expect(deleteMessage).toHaveBeenCalledWith('m1');
  });

  it('renders breadcrumb navigation', () => {
    vi.mocked(useHeliosData).mockReturnValue(mockCtx([MSG]));
    renderPage();

    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(breadcrumb).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Work' }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Messages' }).length).toBeGreaterThan(0);
  });
});
