import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it } from 'vitest';
import { AdminPageShell, PageShell, type PageShellProps } from '.';

afterEach(cleanup);

it('composes the breadcrumb, page header, related navigation, and content in order', () => {
  const props: PageShellProps = {
    title: 'Inbox',
    description: 'Recent messages',
    avatar: <span>Admin avatar</span>,
    actions: <button type="button">Refresh</button>,
    breadcrumb: <nav aria-label="Breadcrumb">Home</nav>,
    relatedLinks: [{ to: '/leads', label: 'Leads' }],
    relatedLabel: 'Inbox shortcuts',
    children: <p>Inbox content</p>,
    className: 'mx-auto',
  };
  const { container } = render(
    <MemoryRouter>
      <AdminPageShell {...props} />
    </MemoryRouter>
  );

  const shell = container.firstElementChild;
  expect(shell?.className).toBe('min-w-0 w-full max-w-full mx-auto');
  const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
  const header = screen.getByRole('banner');
  const related = screen.getByRole('navigation', { name: 'Inbox shortcuts' });
  expect(screen.getAllByRole('navigation', { name: 'Breadcrumb' })).toHaveLength(1);
  expect(screen.getAllByRole('navigation', { name: 'Inbox shortcuts' })).toHaveLength(1);
  expect(screen.getAllByRole('banner')).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(Array.from(shell?.children ?? [])).toEqual([
    breadcrumb,
    header,
    related,
    screen.getByText('Inbox content'),
  ]);
  expect(within(header).getByRole('heading', { level: 1, name: 'Inbox' })).toBeTruthy();
  expect(within(header).getByText('Recent messages')).toBeTruthy();
  expect(within(header).getByText('Admin avatar')).toBeTruthy();
  expect(within(header).getByRole('button', { name: 'Refresh' })).toBeTruthy();
  expect(within(related).getByRole('link', { name: 'Leads' }).getAttribute('href')).toBe('/leads');
});

it('exposes the same shell as PageShell and omits navigation without links or breadcrumb', () => {
  expect(PageShell).toBe(AdminPageShell);
  const { container } = render(
    <PageShell title="Portfolio" relatedLinks={[]}>
      Holdings
    </PageShell>
  );

  expect(screen.queryByRole('navigation')).toBeNull();
  expect(screen.getByText('Holdings')).toBeTruthy();
  expect(container.firstElementChild?.className).toBe('min-w-0 w-full max-w-full');
});
