import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ScopeProfileCloneDialog from './ScopeProfileCloneDialog';
import { cloneProfile } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({ cloneProfile: vi.fn() }));

const SOURCE = {
  name: 'admin',
  label: 'Admin',
  scope_text: 'Admin scope',
  in_scope: ['admin console'],
  out_of_scope: ['finance'],
  created_at: null,
  updated_at: null,
};

afterEach(cleanup);

describe('ScopeProfileCloneDialog', () => {
  it('renders source context and keeps confirm disabled until a name is entered', () => {
    render(<ScopeProfileCloneDialog source={SOURCE} onClose={vi.fn()} onCloned={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Clone scope profile' })).toBeTruthy();
    expect(screen.getByText(/Cloned from: Admin/)).toBeTruthy();
    expect(screen.getByText('Admin scope')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Clone profile' }).getAttribute('disabled')
    ).not.toBeNull();
  });

  it('submits with trimmed name and calls onCloned', async () => {
    vi.mocked(cloneProfile).mockResolvedValue({ ...SOURCE, name: 'admin-copy' });
    const onCloned = vi.fn();

    render(<ScopeProfileCloneDialog source={SOURCE} onClose={vi.fn()} onCloned={onCloned} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: '  admin-copy  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clone profile' }));

    await waitFor(() => expect(onCloned).toHaveBeenCalled());
    expect(cloneProfile).toHaveBeenCalledWith('admin', { name: 'admin-copy' });
  });

  it('renders the field error inline on rejection', async () => {
    vi.mocked(cloneProfile).mockRejectedValue(new Error('profile admin-copy already exists'));

    render(<ScopeProfileCloneDialog source={SOURCE} onClose={vi.fn()} onCloned={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'admin-copy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Clone profile' }));

    expect(await screen.findByText('profile admin-copy already exists')).toBeTruthy();
  });

  it('dismisses on Escape', () => {
    const onClose = vi.fn();

    render(<ScopeProfileCloneDialog source={SOURCE} onClose={onClose} onCloned={vi.fn()} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalled();
  });

  it('dismisses on Cancel', () => {
    const onClose = vi.fn();

    render(<ScopeProfileCloneDialog source={SOURCE} onClose={onClose} onCloned={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalled();
  });
});
