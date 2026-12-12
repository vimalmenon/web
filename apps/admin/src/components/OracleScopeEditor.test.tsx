import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import OracleScopeEditor from './OracleScopeEditor';
import { getOracleScope, updateOracleScope } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getOracleScope: vi.fn(),
  updateOracleScope: vi.fn(),
}));

const scope = {
  scope_text: 'Platform scope text',
  in_scope: ['admin console', 'microservices'],
  out_of_scope: ['finance'],
  version: 3,
  updated_at: '2025-01-01T00:00:00Z',
  updated_by: 'vimal',
  history: [{ scope_text: 'old', version: 2, updated_by: 'vimal', updated_at: 't0' }],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOracleScope).mockResolvedValue(scope);
  vi.mocked(updateOracleScope).mockResolvedValue({
    ...scope,
    scope_text: 'New scope',
    version: 4,
  });
});

afterEach(cleanup);

describe('OracleScopeEditor', () => {
  it('loads and shows current scope', async () => {
    render(<OracleScopeEditor />);

    await waitFor(() => expect(getOracleScope).toHaveBeenCalled());
    expect((screen.getByLabelText('Scope description') as HTMLTextAreaElement).value).toBe(
      'Platform scope text'
    );
    expect(screen.getByText(/v3/)).toBeTruthy();
  });

  it('shows current in-scope items as chips', async () => {
    render(<OracleScopeEditor />);

    await waitFor(() => expect(getOracleScope).toHaveBeenCalled());
    expect(screen.getByText('admin console')).toBeTruthy();
    expect(screen.getByText('microservices')).toBeTruthy();
  });

  it('editing scope text and saving calls update', async () => {
    render(<OracleScopeEditor />);

    await waitFor(() => expect(getOracleScope).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: 'New scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save scope/ }));

    await waitFor(() => expect(updateOracleScope).toHaveBeenCalled());
    const arg = vi.mocked(updateOracleScope).mock.calls[0][0];
    expect(arg.scope_text).toBe('New scope');
    expect(Array.isArray(arg.in_scope)).toBe(true);
  });

  it('empty scope blocks save with error', async () => {
    render(<OracleScopeEditor />);

    await waitFor(() => expect(getOracleScope).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save scope/ }));

    await waitFor(() => expect(screen.getByText(/cannot be empty/i)).toBeTruthy());
    expect(vi.mocked(updateOracleScope)).not.toHaveBeenCalled();
  });

  it('shows error when load fails', async () => {
    vi.mocked(getOracleScope).mockRejectedValue(new Error('x'));
    render(<OracleScopeEditor />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });
});
