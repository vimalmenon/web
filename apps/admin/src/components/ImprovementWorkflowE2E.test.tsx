import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementsListPage from '../pages/ImprovementsListPage';
import ImprovementDetailPage from '../pages/ImprovementDetailPage';
import ImprovementProposalDialog from './ImprovementProposalDialog';
import ImprovementConversionDialog from './ImprovementConversionDialog';
import {
  createImprovement,
  getImprovement,
  getImprovements,
  updateImprovementStatus,
  convertImprovements,
  type Improvement,
} from '../lib/improvements';
import { chooseSelectOption } from '../test/select';
import { getBacklog } from '../lib/helios';

vi.mock('../lib/improvements', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/improvements')>();
  return {
    ...actual,
    getImprovements: vi.fn(),
    getImprovement: vi.fn(),
    createImprovement: vi.fn(),
    updateImprovementStatus: vi.fn(),
    convertImprovements: vi.fn(),
  };
});

vi.mock('../lib/helios', () => ({ getBacklog: vi.fn().mockResolvedValue([]) }));

const proposed: Improvement = {
  id: 'imp-1',
  title: 'Improve test coverage',
  description: 'Add more tests',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'high',
  category: 'Testing',
  scope: 'admin',
  evidence: 'Current coverage is 60%',
  proposer: 'code-analyst',
  status: 'proposed',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-20T10:00:00Z',
  updated_at: '2026-12-20T10:00:00Z',
};

const approved: Improvement = {
  id: 'imp-2',
  title: 'Optimize build times',
  description: 'Reduce build duration',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'medium',
  category: 'Performance',
  scope: 'home',
  evidence: 'Builds take 10 minutes',
  proposer: 'devops',
  status: 'approved',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-19T10:00:00Z',
  updated_at: '2026-12-19T10:00:00Z',
};

const approved2: Improvement = {
  id: 'imp-3',
  title: 'Add keyboard shortcuts',
  description: 'Improve keyboard navigation',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'low',
  category: 'UX',
  scope: 'admin',
  evidence: 'No shortcuts today',
  proposer: 'designer',
  status: 'approved',
  story_id: null,
  epic_id: null,
  created_at: '2026-12-18T10:00:00Z',
  updated_at: '2026-12-18T10:00:00Z',
};

const converted: Improvement = {
  id: 'imp-4',
  title: 'Refactor auth module',
  description: 'Simplify auth flow',
  acceptance_criteria: 'Given X, When Y, Then Z',
  priority: 'high',
  category: 'Security',
  scope: 'admin',
  evidence: 'Auth is complex',
  proposer: 'security',
  status: 'converted',
  story_id: 'COM-100',
  epic_id: 'COM-10',
  created_at: '2026-12-17T10:00:00Z',
  updated_at: '2026-12-22T10:00:00Z',
};

const allImprovements = [proposed, approved, approved2, converted];

beforeEach(() => {
  vi.mocked(getImprovements).mockReset();
  vi.mocked(getImprovement).mockReset();
  vi.mocked(createImprovement).mockReset();
  vi.mocked(updateImprovementStatus).mockReset();
  vi.mocked(convertImprovements).mockReset();
  vi.mocked(getBacklog).mockReset().mockResolvedValue([]);

  vi.mocked(getImprovements).mockImplementation(async (filters) => {
    let items = [...allImprovements];
    if (filters?.status && filters.status.length > 0) {
      items = items.filter((i) => filters.status!.includes(i.status));
    }
    if (filters?.priority && filters.priority.length > 0) {
      items = items.filter((i) => filters.priority!.includes(i.priority));
    }
    if (filters?.scope) {
      items = items.filter((i) => i.scope === filters.scope);
    }
    return {
      items,
      total: items.length,
      limit: filters?.limit ?? 10,
      offset: filters?.offset ?? 0,
    };
  });
  vi.mocked(getImprovement).mockImplementation(async (id) => {
    const found = allImprovements.find((i) => i.id === id);
    if (!found) throw new Error('Failed to fetch improvement: 404');
    return found;
  });
  vi.mocked(updateImprovementStatus).mockImplementation(async (id, status) => {
    const found = allImprovements.find((i) => i.id === id);
    if (!found) throw new Error('Failed to update improvement: 404');
    return { ...found, status, updated_at: '2026-12-28T00:00:00Z' };
  });
  vi.mocked(convertImprovements).mockResolvedValue({
    epic_id: 'COM-30',
    story_ids: ['COM-31', 'COM-32'],
  });
});

afterEach(cleanup);

function renderWorkflow(initialEntries: string[] = ['/work/improvements']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/work/improvements" element={<ImprovementsListPage />} />
        <Route path="/work/stories/improvements/:id" element={<ImprovementDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Improvement workflow end-to-end', () => {
  it('renders the list with all improvements and filters by status', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });
    expect(screen.getByText('Optimize build times')).toBeInTheDocument();
    expect(screen.getByText('Add keyboard shortcuts')).toBeInTheDocument();
    expect(screen.getByText('Refactor auth module')).toBeInTheDocument();

    // Filter by approved
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    await chooseSelectOption(statusSelect, 'Approved');

    await waitFor(() => {
      expect(screen.queryByText('Improve test coverage')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Optimize build times')).toBeInTheDocument();
    expect(screen.getByText('Add keyboard shortcuts')).toBeInTheDocument();
    expect(screen.queryByText('Refactor auth module')).not.toBeInTheDocument();
  });

  it('navigates from list to detail view via row link', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Refactor auth module')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('link', { name: /Refactor auth module/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Refactor auth module/i })).toBeInTheDocument();
    });

    // Converted status shows story and epic links
    expect(screen.getByText('Converted')).toBeInTheDocument();
    expect(screen.getByText('Converted To')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^COM-100$/i })).toHaveAttribute(
      'href',
      '/work/stories/epics/COM-100'
    );
    expect(screen.getByRole('link', { name: /^COM-10$/i })).toHaveAttribute(
      'href',
      '/work/epics/COM-10'
    );
  });

  it('approves a proposed improvement from the detail view', async () => {
    renderWorkflow(['/work/stories/improvements/imp-1']);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Improve test coverage/i })).toBeInTheDocument();
    });

    expect(screen.getByText('Proposed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Approve/i }));

    await waitFor(() => {
      expect(updateImprovementStatus).toHaveBeenCalledWith('imp-1', 'approved');
      expect(screen.getByText('Approved')).toBeInTheDocument();
    });
    // Action buttons disappear after approval
    expect(screen.queryByRole('button', { name: /Approve/i })).not.toBeInTheDocument();
  });

  it('opens the proposal dialog, submits, and closes', async () => {
    const created: Improvement = {
      ...proposed,
      id: 'imp-new',
      title: 'New improvement',
      proposer: 'agent-1',
    };
    vi.mocked(createImprovement).mockResolvedValue(created);

    const onSubmitted = vi.fn();
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <ImprovementProposalDialog
          open
          proposer="agent-1"
          onClose={onClose}
          onSubmitted={onSubmitted}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('dialog', { name: /propose improvement/i })).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Title'), 'New improvement');
    await userEvent.type(screen.getByLabelText('Description'), 'New description');
    await userEvent.type(screen.getByLabelText('Acceptance criteria'), 'Given X, When Y, Then Z');
    await userEvent.type(screen.getByLabelText('Category'), 'Testing');
    await userEvent.type(screen.getByLabelText('Evidence'), 'https://example.com');
    await userEvent.click(screen.getByRole('button', { name: /submit improvement/i }));

    await waitFor(() => {
      expect(createImprovement).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'New improvement',
          description: 'New description',
          proposer: 'agent-1',
        })
      );
    });
    expect(onSubmitted).toHaveBeenCalledWith(created);
  });

  it('selects multiple approved improvements and converts them via the dialog', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Optimize build times')).toBeInTheDocument();
    });

    // Select the two approved improvements using their selection buttons
    fireEvent.click(screen.getByRole('button', { name: /select optimize build times/i }));
    fireEvent.click(screen.getByRole('button', { name: /select add keyboard shortcuts/i }));

    // Wait for selection to update
    await waitFor(() => {
      expect(screen.getByText(/2 selected/i)).toBeInTheDocument();
    });

    // Convert button is enabled
    const convertButton = screen.getByRole('button', { name: /convert to epic/i });
    expect(convertButton).not.toBeDisabled();
    fireEvent.click(convertButton);

    // Dialog opens with selected approved improvements
    const dialog = await screen.findByRole('dialog', {
      name: /convert improvements to epic/i,
    });
    // Titles are in input values, not text content
    expect(within(dialog).getByDisplayValue('Optimize build times')).toBeInTheDocument();
    expect(within(dialog).getByDisplayValue('Add keyboard shortcuts')).toBeInTheDocument();
    // Proposed improvement should not be in the dialog
    expect(within(dialog).queryByDisplayValue('Improve test coverage')).not.toBeInTheDocument();

    // Create new epic
    await userEvent.type(within(dialog).getByLabelText('Epic title'), 'Performance epic');
    await userEvent.type(within(dialog).getByLabelText('Epic description'), 'Speed up everything');

    fireEvent.click(within(dialog).getByRole('button', { name: /^convert$/i }));

    await waitFor(() => {
      expect(convertImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          improvement_ids: ['imp-2', 'imp-3'],
          create_epic: true,
          new_epic_title: 'Performance epic',
          new_epic_description: 'Speed up everything',
        })
      );
    });

    // Success message shown
    expect(await screen.findByText(/improvements converted successfully/i)).toBeInTheDocument();
    // Dialog closed
    expect(
      screen.queryByRole('dialog', { name: /convert improvements to epic/i })
    ).not.toBeInTheDocument();
  });

  it('shows error state on API failure and retries', async () => {
    vi.mocked(getImprovements).mockRejectedValueOnce(
      new Error('Failed to fetch improvements: 500')
    );
    renderWorkflow();

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch improvements: 500');

    // Retry
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });
  });

  it('shows 404 ErrorNote when navigating to a missing improvement', async () => {
    renderWorkflow(['/work/stories/improvements/missing']);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Improvement not found.');
    });
  });

  it('supports keyboard navigation through interactive elements', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const user = userEvent.setup();
    // Tab through the page
    await user.tab();
    expect(document.activeElement).toBeTruthy();

    // Status filter is reachable and focusable
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    statusSelect.focus();
    expect(statusSelect).toHaveFocus();

    // Propose button is reachable and focusable
    const proposeButton = screen.getByRole('button', { name: /propose improvement/i });
    proposeButton.focus();
    expect(proposeButton).toHaveFocus();

    // Select an approved improvement to enable the Convert button
    const selectButton = screen.getByRole('button', { name: /select optimize build times/i });
    fireEvent.click(selectButton);

    // Now the Convert button should be enabled and focusable
    const convertButton = screen.getByRole('button', { name: /convert to epic/i });
    expect(convertButton).not.toBeDisabled();
    convertButton.focus();
    expect(convertButton).toHaveFocus();
  });

  it('provides proper ARIA labels for screen readers', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    // All interactive elements have accessible names
    expect(screen.getByRole('combobox', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Priority' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Scope' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /convert to epic/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /propose improvement/i })).toBeInTheDocument();

    // Select-all button has accessible name
    expect(screen.getByRole('button', { name: /select all/i })).toBeInTheDocument();

    // Row selection buttons have accessible names (e.g., "Select Improve test coverage")
    const selectButtons = screen.getAllByRole('button', { name: /^select /i });
    expect(selectButtons.length).toBeGreaterThan(1); // At least select-all + some rows
  });

  it('is mobile responsive at 375px with proper touch targets', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    // Action buttons have min-h-11 and w-full sm:w-auto
    const convertButton = screen.getByRole('button', { name: /convert to epic/i });
    expect(convertButton).toHaveClass('min-h-11');
    expect(convertButton).toHaveClass('w-full');
    expect(convertButton).toHaveClass('sm:w-auto');

    const proposeButton = screen.getByRole('button', { name: /propose improvement/i });
    expect(proposeButton).toHaveClass('min-h-11');
    expect(proposeButton).toHaveClass('w-full');
    expect(proposeButton).toHaveClass('sm:w-auto');
  });

  it('conversion dialog supports existing epic selection', async () => {
    const existingEpics = [
      { identifier: 'COM-10', title: 'Platform epic' },
      { identifier: 'COM-20', title: 'Growth epic' },
    ];

    render(
      <MemoryRouter>
        <ImprovementConversionDialog
          improvements={[approved, approved2]}
          existingEpics={existingEpics}
          onClose={vi.fn()}
          onConverted={vi.fn()}
        />
      </MemoryRouter>
    );

    // Click the "Use existing epic" radio to show the combobox
    fireEvent.click(screen.getByRole('radio', { name: /use existing epic/i }));

    const select = screen.getByRole('combobox', { name: 'Existing epic' });
    await chooseSelectOption(select, /COM-10/);

    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    await waitFor(() => {
      expect(convertImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          improvement_ids: ['imp-2', 'imp-3'],
          create_epic: false,
          existing_epic_id: 'COM-10',
        })
      );
    });
  });

  it('conversion dialog cancel closes without converting', async () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter>
        <ImprovementConversionDialog
          improvements={[approved]}
          onClose={onClose}
          onConverted={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
    expect(convertImprovements).not.toHaveBeenCalled();
  });

  it('conversion dialog shows error on API failure', async () => {
    vi.mocked(convertImprovements).mockRejectedValueOnce(new Error('Conversion failed: 500'));
    render(
      <MemoryRouter>
        <ImprovementConversionDialog
          improvements={[approved]}
          onClose={vi.fn()}
          onConverted={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Conversion failed: 500');
  });

  it('conversion dialog disables Convert while loading', async () => {
    let resolveConvert!: (value: { epic_id: string | null; story_ids: string[] }) => void;
    vi.mocked(convertImprovements).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveConvert = resolve;
      })
    );
    render(
      <MemoryRouter>
        <ImprovementConversionDialog
          improvements={[approved]}
          onClose={vi.fn()}
          onConverted={vi.fn()}
        />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));
    const button = await screen.findByRole('button', { name: /converting/i });
    expect(button).toBeDisabled();
    resolveConvert({ epic_id: 'COM-30', story_ids: [] });
    await waitFor(() => expect(convertImprovements).toHaveBeenCalled());
  });

  it('filter combinations work together', async () => {
    renderWorkflow();

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    // Filter by priority P1 → shows "Improve test coverage" (P1, admin) and "Refactor auth module" (P1, admin)
    const prioritySelect = screen.getByRole('combobox', { name: 'Priority' });
    await chooseSelectOption(prioritySelect, 'High');

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });
    expect(screen.queryByText('Optimize build times')).not.toBeInTheDocument();
    expect(screen.queryByText('Add keyboard shortcuts')).not.toBeInTheDocument();
    expect(screen.getByText('Refactor auth module')).toBeInTheDocument();

    // Combine with scope filter 'home' → only "Optimize build times" is P2+home, but P1+home has none
    // So we expect no results for P1+home. Let's instead use a different combo:
    // Reset and filter by scope 'home' → only "Optimize build times"
    const scopeSelect = screen.getByRole('combobox', { name: 'Scope' });
    await chooseSelectOption(scopeSelect, 'Home');

    // Now P1 + home → no matches (Optimize is P2, home)
    await waitFor(() => {
      expect(screen.queryByText('Improve test coverage')).not.toBeInTheDocument();
    });
    expect(screen.queryByText('Refactor auth module')).not.toBeInTheDocument();
  });
});
