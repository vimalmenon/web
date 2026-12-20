import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import BackupsPage from './BackupsPage';

describe('BackupsPage empty ListResponse', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 }))
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('unwraps an empty ListResponse and renders the shared EmptyNote with no rows', async () => {
    render(<BackupsPage />);

    const empty = await screen.findByText('No backups yet. Trigger a backup to get started.');
    expect(empty.classList.contains('rounded-card')).toBe(true);
    expect(empty.classList.contains('border-dashed')).toBe(true);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('row')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
