import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AlertBadge } from './AlertBadge';

afterEach(cleanup);

describe('AlertBadge', () => {
  it('renders notification and alert links', () => {
    render(
      <MemoryRouter>
        <AlertBadge />
      </MemoryRouter>
    );

    const notificationsLink = screen.getByRole('link', {
      name: 'Your notifications',
    });
    expect(notificationsLink).toBeTruthy();
    expect(notificationsLink.getAttribute('href')).toBe('/notifications');

    const alertsLink = screen.getByRole('link', { name: 'System alerts' });
    expect(alertsLink).toBeTruthy();
    expect(alertsLink.getAttribute('href')).toBe('/alerts');
  });
});
