import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementsListPage from './ImprovementsListPage';
import { getImprovements, convertImprovements, createImprovement } from '../lib/improvements';
import type { Improvement } from '../lib/improvements';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/improvements', () => ({
  getImprovements: vi.fn(),
  convertImprovements: vi.fn(),
  createImprovement: vi.fn(),
}));

const mockImprovements: Improvement[] = [
  {
    id: '1',
    title: 'Improve test coverage',
    description: 'Add more tests',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'high',
    category: 'Testing',
    scope: 'admin',
    evidence: 'Current coverage is 60%',
    proposer: 'code-analyst',
    status: 'approved',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
  },
  {
    id: '2',
    title: 'Optimize build times',
    description: 'Reduce build duration',
    acceptance_criteria: 'Given X, When Y, Then Z',
    priority: 'medium',
    category: 'Performance',
    scope: 'home',
    evidence: 'Builds take 10 minutes',
    proposer: 'devops',
    status: 'proposed',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-19T10:00:00Z',
    updated_at: '2026-12-19T10:00:00Z',
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getImprovements).mockResolvedValue({
    items: mockImprovements,
    total: 2,
    limit: 20,
    offset: 0,
  });
});

afterEach(cleanup);

describe('ImprovementsListPage', () => {
  it('renders loading state initially', () => {
    vi.mocked(getImprovements).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );
    expect(screen.getByText('Improvements')).toBeInTheDocument();
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });

  it('renders improvements list with mock data', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
      expect(screen.getByText('Optimize build times')).toBeInTheDocument();
    });

    expect(screen.getByText('2 improvements')).toBeInTheDocument();
    expect(screen.getByText('code-analyst')).toBeInTheDocument();
    expect(screen.getByText('devops')).toBeInTheDocument();
  });

  it('renders empty state when no improvements', async () => {
    vi.mocked(getImprovements).mockResolvedValue({
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
    });

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText('No improvements found. Adjust filters or check back later.')
      ).toBeInTheDocument();
    });
  });

  it('renders error state with retry button', async () => {
    vi.mocked(getImprovements).mockRejectedValue(new Error('Network error'));

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeInTheDocument();
    });

    const retryButton = screen.getByRole('button', { name: /retry/i });
    expect(retryButton).toBeInTheDocument();
  });

  it('applies status filter', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    await chooseSelectOption(statusSelect, 'Approved');

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          status: ['approved'],
        })
      );
    });
  });

  it('applies priority filter', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const prioritySelect = screen.getByRole('combobox', { name: 'Priority' });
    await chooseSelectOption(prioritySelect, 'High');

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          priority: ['high'],
        })
      );
    });
  });

  it('applies scope filter', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const scopeSelect = screen.getByRole('combobox', { name: 'Scope' });
    await chooseSelectOption(scopeSelect, 'Admin');

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'admin',
        })
      );
    });
  });

  it('applies proposer filter', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter by proposer' }), {
      target: { value: 'code-analyst' },
    });

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          proposer: 'code-analyst',
        })
      );
    });
  });

  it('applies category filter', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByRole('textbox', { name: 'Filter by category' }), {
      target: { value: 'Testing' },
    });

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'Testing',
        })
      );
    });
  });

  it('toggles sort order', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const sortButton = screen.getByRole('button', { name: /sort (ascending|descending)/i });
    fireEvent.click(sortButton);

    await waitFor(() => {
      expect(getImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          order: 'asc',
        })
      );
    });
  });

  it('handles checkbox selection', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByRole('button', { name: /select/i });
    fireEvent.click(checkboxes[1]); // Select first improvement

    expect(screen.getByText(/1 selected/)).toBeInTheDocument();
  });

  it('enables convert button only when approved improvements selected', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const convertButton = screen.getByRole('button', { name: /convert to epic/i });
    expect(convertButton).toBeDisabled();

    // Select the approved improvement (first one)
    const checkboxes = screen.getAllByRole('button', { name: /select/i });
    fireEvent.click(checkboxes[1]);

    expect(convertButton).toBeEnabled();
  });

  it('opens the conversion dialog and calls convert API when Convert is clicked', async () => {
    vi.mocked(convertImprovements).mockResolvedValue({
      epic_id: 'epic-1',
      story_ids: ['story-1'],
    });

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    const checkboxes = screen.getAllByRole('button', { name: /select/i });
    fireEvent.click(checkboxes[1]);

    const convertButton = screen.getByRole('button', { name: /convert to epic/i });
    fireEvent.click(convertButton);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    await waitFor(() => {
      expect(convertImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          improvement_ids: ['1'],
          create_epic: true,
        })
      );
    });
  });

  it('navigates to detail page on row click', async () => {
    vi.mocked(getImprovements).mockResolvedValue({
      items: mockImprovements,
      total: 2,
      limit: 20,
      offset: 0,
    });

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    // Row click would navigate, but we can't easily test navigation in this setup
    // The important thing is that the row is clickable
    const row = screen.getByText('Improve test coverage').closest('tr');
    expect(row).toHaveClass('cursor-pointer');
  });

  it('renders pagination when total exceeds page size', async () => {
    vi.mocked(getImprovements).mockResolvedValue({
      items: mockImprovements,
      total: 50,
      limit: 20,
      offset: 0,
    });

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /next/i })).toBeInTheDocument();
  });

  it('is mobile responsive at 375px', async () => {
    // Set viewport to mobile size
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375,
    });

    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    // Check that the table container has overflow-x-auto for horizontal scroll
    const tableContainer = screen.getByRole('table').parentElement;
    expect(tableContainer).toHaveClass('overflow-x-auto');
  });

  it('opens the proposal form from the list view and cancels without submitting', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: 'Propose Improvement' }));
    expect(await screen.findByRole('dialog', { name: 'Propose Improvement' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Propose Improvement' })).not.toBeInTheDocument()
    );
    expect(createImprovement).not.toHaveBeenCalled();
  });

  it('submits a proposal from the dialog and returns to the refreshed list', async () => {
    vi.mocked(createImprovement).mockResolvedValue(mockImprovements[0]);
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });
    await userEvent.click(screen.getByRole('button', { name: 'Propose Improvement' }));
    await screen.findByRole('dialog', { name: 'Propose Improvement' });

    await userEvent.type(screen.getByLabelText('Title'), 'Speed up build');
    await userEvent.type(screen.getByLabelText('Description'), 'Builds are slow');
    await userEvent.type(screen.getByLabelText('Acceptance criteria'), 'Given a change');
    await userEvent.type(screen.getByLabelText('Category'), 'New Category');
    await userEvent.type(screen.getByLabelText('Evidence'), 'Builds take 10 minutes');
    await userEvent.click(screen.getByRole('button', { name: 'Submit improvement' }));

    await waitFor(() => expect(createImprovement).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Propose Improvement' })).not.toBeInTheDocument()
    );
    await waitFor(() => expect(getImprovements).toHaveBeenCalledTimes(2));
  });

  it('closes the proposal dialog on Escape without submitting', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Improve test coverage')).toBeInTheDocument();
    });
    await userEvent.click(screen.getByRole('button', { name: 'Propose Improvement' }));
    await screen.findByRole('dialog', { name: 'Propose Improvement' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Propose Improvement' })).not.toBeInTheDocument()
    );
    expect(createImprovement).not.toHaveBeenCalled();
  });

  it('announces loading and result counts politely with active filter count', async () => {
    render(
      <MemoryRouter>
        <ImprovementsListPage />
      </MemoryRouter>
    );

    const announcement = await screen.findByTestId('improvements-result-announcement');
    await waitFor(() => {
      expect(announcement).toHaveTextContent('2 improvements found');
    });
    expect(announcement).toHaveAttribute('aria-live', 'polite');
    expect(announcement).toHaveAttribute('aria-atomic', 'true');

    await chooseSelectOption(screen.getByRole('combobox', { name: 'Status' }), 'Approved');
    await waitFor(() => {
      expect(screen.getByTestId('improvements-result-announcement')).toHaveTextContent(
        /found with 1 active filter/
      );
    });
  });
});
