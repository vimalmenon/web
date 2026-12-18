import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StorySpecs } from './StorySpecs';
import type { StorySpecValues } from './StorySpecs';

afterEach(cleanup);

const values = (overrides: Partial<StorySpecValues> = {}): StorySpecValues => ({
  acceptance_criteria: '',
  test_notes: '',
  copilot_prompt: '',
  blocked_by: [],
  test_evidence: [],
  ...overrides,
});

describe('StorySpecs', () => {
  it('renders non-empty acceptance criteria and test notes in read-only mode', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        readOnly
        values={values({
          acceptance_criteria: 'Given a story, show its criteria.',
          test_notes: 'Verify the story details.',
        })}
      />
    );

    expect(screen.getByText('Acceptance criteria')).toBeTruthy();
    expect(screen.getByText('Given a story, show its criteria.')).toBeTruthy();
    expect(screen.getByText('Test notes')).toBeTruthy();
    expect(screen.getByText('Verify the story details.')).toBeTruthy();
  });

  it('uses a mobile-first grid wrapper with responsive columns', () => {
    const expectResponsiveGrid = (grid: Element | null) => {
      expect(grid?.className.split(/\s+/)).toEqual(
        expect.arrayContaining(['grid', 'grid-cols-1', 'gap-3', 'sm:grid-cols-2', 'lg:grid-cols-3'])
      );
      expect(grid?.className).not.toMatch(/(?:^|\s)grid-cols-[2-9](?:\s|$)/);
      expect(grid?.classList.contains('md:grid-cols-2')).toBe(false);
      expect(grid?.closest('section')?.outerHTML).not.toMatch(/\[[0-9]+px\]/);
    };

    const specs = values({
      acceptance_criteria: 'Criteria',
      test_notes: 'Notes',
      blocked_by: ['COM-100'],
    });
    const { rerender } = render(<StorySpecs identifier="COM-123" readOnly values={specs} />);
    const readOnlyGrid = screen.getByText('Acceptance criteria').closest('.grid');
    expectResponsiveGrid(readOnlyGrid);

    rerender(<StorySpecs identifier="COM-123" values={specs} />);
    const editGrid = screen.getByLabelText('Acceptance criteria').closest('.grid');
    expectResponsiveGrid(editGrid);
    expect(
      screen.getByLabelText('Blocked by').closest('label')?.classList.contains('md:col-span-2')
    ).toBe(true);
    expect(
      screen
        .getByRole('button', { name: 'Save specs' })
        .parentElement?.classList.contains('md:col-span-2')
    ).toBe(true);
  });

  it('renders blocked stories in read-only mode', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        readOnly
        values={values({ blocked_by: ['COM-100', 'COM-101'] })}
      />
    );

    expect(screen.getByText('Blocked by')).toBeTruthy();
    expect(screen.getByText('COM-100, COM-101')).toBeTruthy();
  });

  it('renders HTTP test evidence as safe links', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        readOnly
        values={values({ test_evidence: ['https://example.com/run/123'] })}
      />
    );

    const link = screen.getByRole('link', { name: 'https://example.com/run/123' });
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('renders non-URL test evidence as plain text', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        readOnly
        values={values({ test_evidence: ['plain note'] })}
      />
    );

    expect(screen.getByText('plain note')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'plain note' })).toBeNull();
  });

  it('renders editable textareas and the Save specs button', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        values={values({ acceptance_criteria: 'Criteria', test_notes: 'Notes' })}
        onSave={vi.fn()}
      />
    );

    expect((screen.getByLabelText('Acceptance criteria') as HTMLTextAreaElement).value).toBe(
      'Criteria'
    );
    expect((screen.getByLabelText('Test notes') as HTMLTextAreaElement).value).toBe('Notes');
    expect(screen.getByRole('button', { name: 'Save specs' })).toBeTruthy();
  });

  it('shows test evidence immediately when existing evidence is present', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        values={values({ test_evidence: ['https://example.com/run/123'] })}
      />
    );

    expect((screen.getByLabelText('Test evidence') as HTMLTextAreaElement).value).toBe(
      'https://example.com/run/123'
    );
  });

  it('reveals optional details when stored specs arrive after loading', () => {
    const { rerender } = render(<StorySpecs identifier="COM-123" values={values()} loading />);
    rerender(<StorySpecs identifier="COM-123" values={values({ blocked_by: ['COM-100'] })} />);
    expect(screen.getByLabelText<HTMLInputElement>('Blocked by').value).toBe('COM-100');
  });

  it('reveals optional details when requested', () => {
    render(<StorySpecs identifier="COM-123" values={values()} />);

    expect(screen.queryByLabelText('Test evidence')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Add optional details' }));
    expect(screen.getByLabelText('Test evidence')).toBeTruthy();
  });

  it('splits comma-separated test evidence and trims empty entries', () => {
    const onChange = vi.fn();
    const initialValues = values({ test_evidence: ['old evidence'] });
    render(<StorySpecs identifier="COM-123" values={initialValues} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Test evidence'), {
      target: { value: 'https://a.com/1, https://b.com/2' },
    });

    expect(onChange).toHaveBeenCalledWith({
      ...initialValues,
      test_evidence: ['https://a.com/1', 'https://b.com/2'],
    });
  });

  it('splits newline-separated test evidence', () => {
    const onChange = vi.fn();
    const initialValues = values({ test_evidence: ['old evidence'] });
    render(<StorySpecs identifier="COM-123" values={initialValues} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Test evidence'), {
      target: { value: 'https://a.com/1\nhttps://b.com/2' },
    });

    expect(onChange).toHaveBeenCalledWith({
      ...initialValues,
      test_evidence: ['https://a.com/1', 'https://b.com/2'],
    });
  });

  it('shows a loading state', () => {
    render(<StorySpecs identifier="COM-123" loading values={values()} />);

    expect(screen.getByText('Loading specs…')).toBeTruthy();
  });

  it('renders copilot prompt and its copy button in read-only mode', () => {
    render(
      <StorySpecs
        identifier="COM-123"
        readOnly
        values={values({ copilot_prompt: 'Run the test suite.' })}
      />
    );

    expect(screen.getByText('Copilot prompt')).toBeTruthy();
    expect(screen.getByText('Run the test suite.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy prompt' })).toBeTruthy();
  });

  it('edits blocked_by as a comma-separated list', () => {
    const onChange = vi.fn();
    const initialValues = values({ blocked_by: ['COM-100'] });
    render(<StorySpecs identifier="COM-123" values={initialValues} onChange={onChange} />);

    const input = screen.getByLabelText('Blocked by') as HTMLInputElement;
    expect(input.value).toBe('COM-100');
    fireEvent.change(input, { target: { value: 'COM-101, COM-102' } });

    expect(onChange).toHaveBeenCalledWith({
      ...initialValues,
      blocked_by: ['COM-101', 'COM-102'],
    });
  });

  it('edits copilot prompt in the optional section', () => {
    render(<StorySpecs identifier="COM-123" values={values({ copilot_prompt: 'Prompt A' })} />);

    expect((screen.getByLabelText('Copilot prompt') as HTMLTextAreaElement).value).toBe('Prompt A');
  });

  it('hides optional details when requested', () => {
    render(<StorySpecs identifier="COM-123" values={values({ blocked_by: ['COM-100'] })} />);

    expect(screen.getByLabelText('Blocked by')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hide optional details' }));
    expect(screen.queryByLabelText('Blocked by')).toBeNull();
    expect(screen.getByRole('button', { name: 'Add optional details' })).toBeTruthy();
  });

  it('does not claim specs were saved before a save', () => {
    render(<StorySpecs identifier="COM-123" values={values()} onSave={vi.fn()} />);

    expect(screen.queryByText('Saved to the story')).toBeNull();
  });
});
