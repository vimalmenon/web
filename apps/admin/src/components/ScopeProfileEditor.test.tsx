import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ScopeProfileEditor from './ScopeProfileEditor';
import { createProfile, updateProfile, type ScopeProfile } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  createProfile: vi.fn(),
  updateProfile: vi.fn(),
}));

const EXISTING: ScopeProfile = {
  name: 'work',
  label: 'Work',
  scope_text: 'Work scope',
  in_scope: ['platform', 'billing'],
  out_of_scope: ['finance'],
  created_at: 't0',
  updated_at: 't0',
};

function fieldError(message: string, errors: { field: string; code: string; message: string }[]) {
  const error = new Error(message) as Error & { errors: typeof errors };
  error.errors = errors;
  return error;
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('ScopeProfileEditor create mode', () => {
  it('keeps Create disabled until a name is entered and submits a trimmed payload', async () => {
    vi.mocked(createProfile).mockResolvedValue({
      name: 'q4-plan',
      label: 'Q4 Plan',
      scope_text: 'Plan scope',
      in_scope: ['roadmap'],
      out_of_scope: ['finance'],
      created_at: null,
      updated_at: null,
    });
    const onSaved = vi.fn();

    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={onSaved} />);

    expect(screen.getByRole('dialog', { name: 'New scope profile' })).toBeTruthy();
    const createButton = screen.getByRole('button', {
      name: 'Create profile',
    }) as HTMLButtonElement;
    expect(createButton.disabled).toBe(true);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: '  q4-plan  ' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Profile label' }), {
      target: { value: '  Q4 Plan  ' },
    });
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: '  Plan scope  ' },
    });
    fireEvent.change(screen.getByLabelText('In scope'), {
      target: { value: 'roadmap\n\n  platform  ' },
    });
    fireEvent.change(screen.getByLabelText('Out of scope'), {
      target: { value: 'finance, legal' },
    });

    expect(createButton.disabled).toBe(false);
    fireEvent.click(createButton);

    await waitFor(() =>
      expect(createProfile).toHaveBeenCalledWith({
        name: 'q4-plan',
        label: 'Q4 Plan',
        scope_text: 'Plan scope',
        in_scope: ['roadmap', 'platform'],
        out_of_scope: ['finance', 'legal'],
      })
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it('renders backend field errors inline on the offending fields', async () => {
    vi.mocked(createProfile).mockRejectedValue(
      fieldError('invalid payload', [
        {
          field: 'name',
          code: 'invalid_value',
          message: 'profile name must start with a lowercase letter or digit',
        },
        {
          field: 'out_of_scope',
          code: 'cross_field',
          message: "out_of_scope entry 'platform' also appears in in_scope",
        },
      ])
    );

    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'Bad Name' },
    });
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: 'Scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create profile' }));

    expect(
      await screen.findByText('profile name must start with a lowercase letter or digit')
    ).toBeTruthy();
    expect(screen.getByText("out_of_scope entry 'platform' also appears in in_scope")).toBeTruthy();

    const nameInput = screen.getByRole('textbox', { name: 'Profile name' });
    expect(nameInput.getAttribute('aria-invalid')).toBe('true');
    expect(nameInput.getAttribute('aria-describedby')).toBe('scope-profile-name-error');
    expect(screen.getByLabelText('Out of scope').getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByText('invalid payload')).toBeNull();
    expect(vi.mocked(createProfile).mock.calls.length).toBe(1);
  });

  it('clears a field error as soon as the user edits that field', async () => {
    vi.mocked(createProfile).mockRejectedValue(
      fieldError('invalid payload', [
        { field: 'label', code: 'too_long', message: 'label must be at most 120 characters' },
      ])
    );

    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'work' },
    });
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: 'Scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create profile' }));

    expect(await screen.findByText('label must be at most 120 characters')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Profile label' }), {
      target: { value: 'fixed' },
    });
    expect(screen.queryByText('label must be at most 120 characters')).toBeNull();
  });

  it('shows unmapped backend errors as a form-level error note', async () => {
    vi.mocked(createProfile).mockRejectedValue(
      fieldError('at least one field is required', [
        { field: 'payload', code: 'cross_field', message: 'at least one field is required' },
      ])
    );

    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'work' },
    });
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: 'Scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create profile' }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText('at least one field is required')).toBeTruthy();
  });

  it('requires a scope description before calling the API', async () => {
    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'work' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create profile' }));

    expect(await screen.findByText('Scope description cannot be empty.')).toBeTruthy();
    expect(createProfile).not.toHaveBeenCalled();
  });

  it('falls back to the error message when the backend returns no structured errors', async () => {
    vi.mocked(createProfile).mockRejectedValue(new Error('Failed to create scope profile: 502'));

    render(<ScopeProfileEditor profile={null} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile name' }), {
      target: { value: 'work' },
    });
    fireEvent.change(screen.getByLabelText('Scope description'), {
      target: { value: 'Scope' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create profile' }));

    expect(await screen.findByText('Failed to create scope profile: 502')).toBeTruthy();
  });
});

describe('ScopeProfileEditor edit mode', () => {
  it('prefills the profile and saves only after a change', async () => {
    vi.mocked(updateProfile).mockResolvedValue({
      ...EXISTING,
      label: 'Work updated',
      in_scope: ['platform', 'billing', 'roadmap'],
    });
    const onSaved = vi.fn();

    render(<ScopeProfileEditor profile={EXISTING} onClose={vi.fn()} onSaved={onSaved} />);

    expect(screen.getByRole('dialog', { name: 'Edit Work' })).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Profile name' })).toBeNull();
    expect((screen.getByRole('textbox', { name: 'Profile label' }) as HTMLInputElement).value).toBe(
      'Work'
    );
    const saveButton = screen.getByRole('button', { name: 'Save changes' }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);

    fireEvent.change(screen.getByRole('textbox', { name: 'Profile label' }), {
      target: { value: 'Work updated' },
    });
    fireEvent.change(screen.getByLabelText('In scope'), {
      target: { value: 'platform\nbilling\nroadmap' },
    });

    expect(saveButton.disabled).toBe(false);
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(updateProfile).toHaveBeenCalledWith('work', {
        label: 'Work updated',
        scope_text: 'Work scope',
        in_scope: ['platform', 'billing', 'roadmap'],
        out_of_scope: ['finance'],
      })
    );
    expect(onSaved).toHaveBeenCalled();
  });

  it('renders a cross-field error inline under out of scope', async () => {
    vi.mocked(updateProfile).mockRejectedValue(
      fieldError('out_of_scope entry also appears in in_scope', [
        {
          field: 'out_of_scope',
          code: 'cross_field',
          message: "out_of_scope entry 'platform' also appears in in_scope",
        },
      ])
    );

    render(<ScopeProfileEditor profile={EXISTING} onClose={vi.fn()} onSaved={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Out of scope'), {
      target: { value: 'platform' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(
      await screen.findByText("out_of_scope entry 'platform' also appears in in_scope")
    ).toBeTruthy();
    expect(screen.getByLabelText('Out of scope').getAttribute('aria-invalid')).toBe('true');
  });

  it('dismisses on Escape and Cancel', () => {
    const onClose = vi.fn();
    const { unmount } = render(
      <ScopeProfileEditor profile={EXISTING} onClose={onClose} onSaved={vi.fn()} />
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();

    const onClose2 = vi.fn();
    render(<ScopeProfileEditor profile={EXISTING} onClose={onClose2} onSaved={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose2).toHaveBeenCalledTimes(1);
  });
});
