import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WorkflowStepsPanel from './WorkflowStepsPanel';
import {
  createWorkflowStep,
  deleteWorkflowStep,
  listWorkflowSteps,
  updateWorkflowStep,
  type WorkflowStep,
} from '../lib/workflowSteps';

vi.mock('../lib/workflowSteps', () => ({
  listWorkflowSteps: vi.fn(),
  createWorkflowStep: vi.fn(),
  updateWorkflowStep: vi.fn(),
  deleteWorkflowStep: vi.fn(),
}));

const step = (overrides: Partial<WorkflowStep> = {}): WorkflowStep => ({
  id: 'step-1',
  name: 'Research',
  purpose: 'Gather sources',
  outputs: ['sources'],
  research_only: true,
  order: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const originalConfirm = window.confirm;

describe('WorkflowStepsPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.confirm = vi.fn().mockReturnValue(false);
  });

  afterEach(() => {
    cleanup();
    window.confirm = originalConfirm;
  });

  it('shows a loading state then renders steps', async () => {
    const firstStep = step({ name: 'Research', purpose: '', outputs: ['sources'] });
    const secondStep = step({
      id: 'step-2',
      name: 'Draft',
      purpose: 'Write the draft',
      outputs: [],
      research_only: false,
      order: 2,
    });
    vi.mocked(listWorkflowSteps).mockResolvedValue([firstStep, secondStep]);

    render(<WorkflowStepsPanel />);

    expect(listWorkflowSteps).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Research')).toBeTruthy();
    expect(screen.getByText('research-only')).toBeTruthy();
    expect(screen.getByText('order 1')).toBeTruthy();
    expect(screen.getByText('No purpose provided.')).toBeTruthy();
    expect(screen.getByText('sources')).toBeTruthy();
    expect(screen.getByText('Draft')).toBeTruthy();
  });

  it('shows empty state when there are no steps', async () => {
    vi.mocked(listWorkflowSteps).mockResolvedValue([]);

    render(<WorkflowStepsPanel />);

    expect(await screen.findByText(/No workflow steps have been configured yet/)).toBeTruthy();
  });

  it('shows an error when listing fails', async () => {
    vi.mocked(listWorkflowSteps).mockRejectedValue(new Error('boom'));

    render(<WorkflowStepsPanel />);

    expect(await screen.findByText(/boom/)).toBeTruthy();
  });

  it('creates a new step', async () => {
    const createdStep = step({
      name: 'Draft',
      purpose: 'Write the draft',
      outputs: ['script', 'outline'],
      research_only: true,
      order: 2,
    });
    vi.mocked(listWorkflowSteps).mockResolvedValueOnce([]).mockResolvedValueOnce([createdStep]);
    vi.mocked(createWorkflowStep).mockResolvedValue(createdStep);

    render(<WorkflowStepsPanel />);
    await screen.findByText(/No workflow steps have been configured yet/);

    fireEvent.change(screen.getByPlaceholderText('Step name'), {
      target: { value: ' Draft ' },
    });
    fireEvent.change(screen.getByPlaceholderText('What this step does'), {
      target: { value: ' Write the draft ' },
    });
    fireEvent.change(screen.getByPlaceholderText('Comma-separated outputs'), {
      target: { value: ' script, outline ' },
    });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Add step' }));

    await waitFor(() => {
      expect(createWorkflowStep).toHaveBeenCalledWith({
        name: 'Draft',
        purpose: 'Write the draft',
        outputs: ['script', 'outline'],
        research_only: true,
        order: 2,
      });
      expect(listWorkflowSteps).toHaveBeenCalledTimes(2);
    });
  });

  it('edits an existing step', async () => {
    const existingStep = step();
    vi.mocked(listWorkflowSteps).mockResolvedValue([existingStep]);
    vi.mocked(updateWorkflowStep).mockResolvedValue(existingStep);

    render(<WorkflowStepsPanel />);
    await screen.findByText(existingStep.name);
    fireEvent.click(screen.getByText('Edit'));

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('Step name'), {
      target: { value: 'Updated research' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(updateWorkflowStep).toHaveBeenCalledWith(existingStep.id, {
        name: 'Updated research',
        purpose: existingStep.purpose,
        outputs: existingStep.outputs,
        research_only: existingStep.research_only,
        order: existingStep.order,
      });
    });
  });

  it('deletes a step when confirmed', async () => {
    const existingStep = step();
    vi.mocked(listWorkflowSteps).mockResolvedValueOnce([existingStep]).mockResolvedValueOnce([]);
    vi.mocked(deleteWorkflowStep).mockResolvedValue(undefined);
    window.confirm = vi.fn().mockReturnValue(true);

    render(<WorkflowStepsPanel />);
    await screen.findByText(existingStep.name);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleteWorkflowStep).toHaveBeenCalledWith(existingStep.id);
      expect(listWorkflowSteps).toHaveBeenCalledTimes(2);
    });
  });

  it('does not delete when cancelled', async () => {
    const existingStep = step();
    vi.mocked(listWorkflowSteps).mockResolvedValue([existingStep]);
    window.confirm = vi.fn().mockReturnValue(false);

    render(<WorkflowStepsPanel />);
    await screen.findByText(existingStep.name);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleteWorkflowStep).not.toHaveBeenCalled();
  });
});
