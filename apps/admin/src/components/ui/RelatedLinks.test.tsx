import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { Bell } from 'lucide-react';
import { RelatedLinks } from './RelatedLinks';

afterEach(cleanup);

describe('RelatedLinks', () => {
  it('renders the Related label and links with 44px targets and visible focus outlines', () => {
    render(
      <MemoryRouter>
        <RelatedLinks
          links={[
            { to: '/alerts', label: 'System alerts' },
            { to: '/metrics', label: 'Metrics', icon: Bell },
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Related')).toBeTruthy();

    const alertsLink = screen.getByRole('link', { name: 'System alerts' });
    expect(alertsLink).toBeTruthy();
    expect(alertsLink.getAttribute('href')).toBe('/alerts');

    const metricsLink = screen.getByRole('link', { name: 'Metrics' });
    expect(metricsLink).toBeTruthy();
    expect(metricsLink.getAttribute('href')).toBe('/metrics');

    expect([...alertsLink.classList]).toEqual(
      expect.arrayContaining([
        'min-h-11',
        'focus-visible:outline-2',
        'focus-visible:outline-offset-2',
        'focus-visible:outline-primary',
      ])
    );
    expect(alertsLink.classList.contains('sm:min-h-0')).toBe(false);
  });

  it('honors a custom aria-label', () => {
    render(
      <MemoryRouter>
        <RelatedLinks links={[{ to: '/x', label: 'X' }]} aria-label="Foo" />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('navigation', { name: 'Foo' })).toHaveLength(1);
  });

  it('renders nothing for empty links', () => {
    const { container } = render(
      <MemoryRouter>
        <RelatedLinks links={[]} />
      </MemoryRouter>
    );

    expect(screen.queryByText('Related')).toBeNull();
    expect(container.firstChild).toBeNull();
  });
});
