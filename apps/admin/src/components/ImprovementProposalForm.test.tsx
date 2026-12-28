import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementProposalForm from './ImprovementProposalForm';
import { createImprovement } from '../lib/improvements';
import type { Improvement } from '../lib/improvements';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/improvements', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/improvements')>();
  return { ...actual, createImprovement: vi.fn() };
});

const created: Improvement = {
  id: 'imp-1',
  title: 'Speed up build',
  description: 'Builds are slow',
  acceptance_criteria: 'Given a change, When CI runs, Then build is faster',
  priority: 'P1',
  category: 'Brand New Category',
  scope: 'vimalmenon',
  evidence: 'Builds take 10 minutes',
  proposer: 'agent-1',
  status: 'proposed',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-28T10:00:00Z',
  updated_at: '2026-12-28T10:00:00Z',
};

beforeEach(() => {
  vi.mocked(createImprovement).mockReset().mockResolvedValue(created);
});

afterEach(cleanup);

async function fillRequiredFields() {
  await userEvent.type(screen.getByLabelText('Title'), 'Speed up build');
  await userEvent.type(screen.getByLabelText('Description'), 'Builds are slow');
  await userEvent.type(
    screen.getByLabelText('Acceptance criteria'),
    'Given a change, When CI runs, Then build is faster'
  );
  await userEvent.type(screen.getByLabelText('Category'), 'Brand New Category');
  await userEvent.type(screen.getByLabelText('Evidence'), 'Builds take 10 minutes');
}

describe('ImprovementProposalForm', () => {
  it('renders all proposal fields with a read-only auto-filled proposer', () => {
    render(<ImprovementProposalForm proposer="agent-1" />);

    expect(screen.getByLabelText('Title')).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
    expect(screen.getByLabelText('Acceptance criteria')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveTextContent('P2 - Medium');
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Scope' })).toHaveTextContent('Admin');
    expect(screen.getByLabelText('Evidence')).toBeInTheDocument();

    const proposer = screen.getByLabelText('Proposer');
    expect(proposer).toHaveValue('agent-1');
    expect(proposer).toHaveAttribute('readonly');
    expect(screen.getByText('Auto-filled from the active profile.')).toBeInTheDocument();
  });

  it('defaults proposer to the active profile name when no prop is supplied', () => {
    render(<ImprovementProposalForm />);
    expect(screen.getByLabelText('Proposer')).toHaveValue('admin');
  });

  it('shows inline validation errors for missing required fields and does not submit', async () => {
    render(<ImprovementProposalForm />);

    await userEvent.click(screen.getByRole('button', { name: 'Submit improvement' }));

    expect(screen.getByText('Title is required.')).toBeInTheDocument();
    expect(screen.getByText('Description is required.')).toBeInTheDocument();
    expect(screen.getByText('Acceptance criteria are required.')).toBeInTheDocument();
    expect(screen.getByText('Category is required.')).toBeInTheDocument();
    expect(screen.getByText('Evidence is required.')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(createImprovement).not.toHaveBeenCalled();
  });

  it('submits trimmed values including a newly created category', async () => {
    const onSubmitted = vi.fn();
    render(<ImprovementProposalForm proposer="agent-1" onSubmitted={onSubmitted} />);

    await userEvent.type(screen.getByLabelText('Title'), '  Speed up build  ');
    await userEvent.type(screen.getByLabelText('Description'), '  Builds are slow  ');
    await userEvent.type(
      screen.getByLabelText('Acceptance criteria'),
      '  Given a change, When CI runs, Then build is faster  '
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Priority' }), 'P1 - High');
    await userEvent.type(screen.getByLabelText('Category'), '  Brand New Category  ');
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Scope' }), 'Vimal Menon');
    await userEvent.type(screen.getByLabelText('Evidence'), '  Builds take 10 minutes  ');

    await userEvent.click(screen.getByRole('button', { name: 'Submit improvement' }));

    await waitFor(() =>
      expect(createImprovement).toHaveBeenCalledWith({
        title: 'Speed up build',
        description: 'Builds are slow',
        acceptance_criteria: 'Given a change, When CI runs, Then build is faster',
        priority: 'P1',
        category: 'Brand New Category',
        scope: 'vimalmenon',
        evidence: 'Builds take 10 minutes',
        proposer: 'agent-1',
      })
    );
    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith(created));
  });

  it('disables submit while submitting and re-enables after success', async () => {
    let resolveCreate: (value: Improvement) => void = () => {};
    vi.mocked(createImprovement).mockImplementation(
      () =>
        new Promise<Improvement>((resolve) => {
          resolveCreate = resolve;
        })
    );
    const onSubmitted = vi.fn();
    render(<ImprovementProposalForm proposer="agent-1" onSubmitted={onSubmitted} />);

    await fillRequiredFields();
    await userEvent.click(screen.getByRole('button', { name: 'Submit improvement' }));

    const submittingButton = screen.getByRole('button', { name: 'Submitting…' });
    expect(submittingButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();

    resolveCreate(created);
    await waitFor(() => expect(onSubmitted).toHaveBeenCalledWith(created));
    expect(screen.getByRole('button', { name: 'Submit improvement' })).toBeEnabled();
  });

  it('shows an API error message and keeps the form open', async () => {
    vi.mocked(createImprovement).mockRejectedValueOnce(new Error('Backend unavailable'));
    const onSubmitted = vi.fn();
    render(<ImprovementProposalForm proposer="agent-1" onSubmitted={onSubmitted} />);

    await fillRequiredFields();
    await userEvent.click(screen.getByRole('button', { name: 'Submit improvement' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Backend unavailable');
    expect(onSubmitted).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Submit improvement' })).toBeEnabled();
  });

  it('cancels without submitting', async () => {
    const onCancel = vi.fn();
    const onSubmitted = vi.fn();
    render(
      <ImprovementProposalForm proposer="agent-1" onCancel={onCancel} onSubmitted={onSubmitted} />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(createImprovement).not.toHaveBeenCalled();
    expect(onSubmitted).not.toHaveBeenCalled();
  });

  it('uses a single-column mobile layout with responsive buttons', () => {
    render(<ImprovementProposalForm />);

    const form = screen.getByRole('button', { name: 'Submit improvement' }).closest('form');
    expect(form?.querySelector('.grid.grid-cols-1')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Submit improvement' })).toHaveClass(
      'w-full',
      'sm:w-auto'
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('w-full', 'sm:w-auto');
  });
});
