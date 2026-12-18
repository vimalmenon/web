import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MessagesPage } from './MessagesPage';
import { useHeliosData } from '../context/HeliosDataContext';
import type { Lead, Message } from '../lib/types';

vi.mock('../context/HeliosDataContext', () => ({
  useHeliosData: vi.fn(),
}));

const MSGS: Message[] = [
  {
    id: 'm1',
    name: 'Jane',
    email: 'jane@example.com',
    subject: 'Hello',
    message: 'Hello there',
    read: false,
    created_at: '2026-12-15T10:00:00Z',
    updated_at: '2026-12-15T10:00:00Z',
  },
  {
    id: 'm2',
    name: 'John',
    email: 'john@example.com',
    subject: 'Hi',
    message: 'Hi there',
    read: true,
    created_at: '2026-12-14T10:00:00Z',
    updated_at: '2026-12-14T10:00:00Z',
  },
];

const markRead = vi.fn();
const deleteMessage = vi.fn();

const contextValue = () => ({
  messages: MSGS,
  msgLoading: false,
  msgError: null,
  fetchMessages: vi.fn(),
  markRead,
  deleteMessage,
  unreadCount: 0,
  leads: [] as Lead[],
  leadLoading: false,
  leadError: null,
  leadDetail: null,
  detailLoading: false,
  fetchLeads: vi.fn(),
  fetchLeadDetail: vi.fn(),
  updateState: vi.fn(),
  hotCount: 0,
  warmCount: 0,
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  markRead.mockReset();
  deleteMessage.mockReset();
});

describe('MessagesPage', () => {
  it('uses fluid max-width classes for truncated message cells', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue());
    render(
      <MemoryRouter>
        <MessagesPage />
      </MemoryRouter>
    );
    for (const text of ['Jane', 'jane@example.com', 'Hello']) {
      const cell = screen.getByText(text);
      expect(cell.className).toContain('max-w-full');
      expect(cell.className).not.toMatch(/max-w-\[\d+px\]/);
    }
  });

  it('renders messages and related links', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue());

    render(
      <MemoryRouter>
        <MessagesPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Inbox')).toBeTruthy();

    const link = screen.getByRole('link', { name: 'Leads' });
    expect(link.getAttribute('href')).toBe('/leads');

    expect(screen.getByText('Hello')).toBeTruthy();
    expect(screen.getByText('Hi')).toBeTruthy();
  });

  it('marks an unread message as read', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue());

    render(
      <MemoryRouter>
        <MessagesPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Mark message from Jane as read' }));

    expect(markRead).toHaveBeenCalledWith('m1');
  });

  it('deletes a message after confirmation', () => {
    vi.mocked(useHeliosData).mockReturnValue(contextValue());
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <MemoryRouter>
        <MessagesPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete message from Jane' }));

    expect(deleteMessage).toHaveBeenCalledWith('m1');
  });
});
