import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ImprovementConversionDialog from './ImprovementConversionDialog';
import { convertImprovements, type Improvement } from '../lib/improvements';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/improvements', () => ({ convertImprovements: vi.fn() }));
vi.mock('../lib/helios', () => ({ getBacklog: vi.fn().mockResolvedValue([]) }));

const improvements: Improvement[] = [
  {
    id: 'imp-1',
    title: 'Raise test coverage',
    description: 'Add tests',
    acceptance_criteria: 'Tests pass',
    priority: 'high',
    category: 'Testing',
    scope: 'admin',
    evidence: '',
    proposer: 'code-analyst',
    status: 'approved',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-20T10:00:00Z',
    updated_at: '2026-12-20T10:00:00Z',
  },
  {
    id: 'imp-2',
    title: 'Optimize builds',
    description: 'Faster builds',
    acceptance_criteria: 'Builds faster',
    priority: 'high',
    category: 'Performance',
    scope: 'home',
    evidence: '',
    proposer: 'devops',
    status: 'approved',
    story_id: null,
    epic_id: null,
    created_at: '2026-12-19T10:00:00Z',
    updated_at: '2026-12-19T10:00:00Z',
  },
];

const existingEpics = [
  { identifier: 'COM-10', title: 'Platform epic' },
  { identifier: 'COM-20', title: 'Growth epic' },
];

beforeEach(() => {
  vi.mocked(convertImprovements).mockReset();
  vi.mocked(convertImprovements).mockResolvedValue({
    epic_id: 'COM-30',
    story_ids: ['COM-31', 'COM-32'],
  });
});

afterEach(cleanup);

function renderDialog(props: Partial<Parameters<typeof ImprovementConversionDialog>[0]> = {}) {
  const onClose = vi.fn();
  const onConverted = vi.fn();
  render(
    <ImprovementConversionDialog
      improvements={improvements}
      existingEpics={existingEpics}
      onClose={onClose}
      onConverted={onConverted}
      {...props}
    />
  );
  return { onClose, onConverted };
}

describe('ImprovementConversionDialog', () => {
  it('renders selected improvements with editable title and auto-populated priority', () => {
    renderDialog();

    expect(
      screen.getByRole('dialog', { name: /convert improvements to epic/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Selected improvements')).toBeInTheDocument();
    const titleInput = screen.getByRole('textbox', { name: /title for raise test coverage/i });
    expect(titleInput).toHaveValue('Raise test coverage');
    const priority = screen.getByRole('combobox', { name: /priority for raise test coverage/i });
    expect(priority).toHaveTextContent('High');
  });

  it('creates a new epic with edited story fields and calls convert API', async () => {
    const { onConverted } = renderDialog();

    fireEvent.change(screen.getByRole('textbox', { name: /title for raise test coverage/i }), {
      target: { value: 'Raise coverage to 90%' },
    });
    const priority = screen.getByRole('combobox', { name: /priority for raise test coverage/i });
    await chooseSelectOption(priority, 'Medium');

    fireEvent.change(screen.getByRole('textbox', { name: 'Epic title' }), {
      target: { value: 'Quality epic' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Epic description' }), {
      target: { value: 'Improve quality' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    await waitFor(() => {
      expect(convertImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          improvement_ids: ['imp-1', 'imp-2'],
          create_epic: true,
          new_epic_title: 'Quality epic',
          new_epic_description: 'Improve quality',
          stories: [
            { improvement_id: 'imp-1', title: 'Raise coverage to 90%', priority: 'medium' },
            { improvement_id: 'imp-2', title: 'Optimize builds', priority: 'high' },
          ],
        })
      );
    });
    expect(onConverted).toHaveBeenCalledWith({
      epic_id: 'COM-30',
      story_ids: ['COM-31', 'COM-32'],
    });
  });

  it('uses an existing epic selection', async () => {
    renderDialog();

    fireEvent.click(screen.getByRole('radio', { name: /use existing epic/i }));
    const select = screen.getByRole('combobox', { name: 'Existing epic' });
    await chooseSelectOption(select, /COM-10/);
    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    await waitFor(() => {
      expect(convertImprovements).toHaveBeenCalledWith(
        expect.objectContaining({
          improvement_ids: ['imp-1', 'imp-2'],
          create_epic: false,
          existing_epic_id: 'COM-10',
        })
      );
    });
  });

  it('shows an error message when conversion fails', async () => {
    vi.mocked(convertImprovements).mockRejectedValueOnce(new Error('Conversion failed: 500'));
    renderDialog();

    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Conversion failed: 500');
  });

  it('disables Convert while conversion is loading', async () => {
    let resolveConvert!: (value: { epic_id: string | null; story_ids: string[] }) => void;
    vi.mocked(convertImprovements).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveConvert = resolve;
      })
    );
    renderDialog();
    fireEvent.click(screen.getByRole('button', { name: /^convert$/i }));

    const button = screen.getByRole('button', { name: /converting/i });
    expect(button).toBeDisabled();
    resolveConvert({ epic_id: 'COM-30', story_ids: [] });
    await waitFor(() => expect(convertImprovements).toHaveBeenCalled());
  });

  it('cancels without converting', () => {
    const { onClose } = renderDialog();

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalled();
    expect(convertImprovements).not.toHaveBeenCalled();
  });

  it('is mobile responsive with full-width touch targets', () => {
    renderDialog();

    const cancel = screen.getByRole('button', { name: /cancel/i });
    expect(cancel).toHaveClass('min-h-11', 'w-full', 'sm:w-auto');
    const convert = screen.getByRole('button', { name: /^convert$/i });
    expect(convert).toHaveClass('min-h-11', 'w-full', 'sm:w-auto');
    expect(screen.getByRole('dialog')).toHaveClass('max-w-[calc(100vw-2rem)]');
  });
});
