import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as Barrel from './index';

afterEach(cleanup);

describe('UI barrel exports', () => {
  it('exports core primitives', () => {
    expect(Barrel.Badge).toBeTruthy();
    expect(Barrel.Button).toBeTruthy();
    expect(Barrel.Card).toBeTruthy();
    expect(Barrel.Input).toBeTruthy();
    expect(Barrel.Textarea).toBeTruthy();
    expect(Barrel.Skeleton).toBeTruthy();
    expect(Barrel.EmptyNote).toBeTruthy();
    expect(Barrel.ErrorNote).toBeTruthy();
  });

  it('exports radix-backed overlay primitives', () => {
    expect(Barrel.Calendar).toBeTruthy();
    expect(Barrel.DatePicker).toBeTruthy();
    expect(Barrel.Dialog).toBeTruthy();
    expect(Barrel.Select).toBeTruthy();
  });

  it('renders Button from barrel with variants and link support', () => {
    render(<Barrel.Button variant="primary">Click me</Barrel.Button>);
    expect(screen.getByRole('button', { name: 'Click me' })).toBeTruthy();
    cleanup();
    render(
      <Barrel.Button href="/next" variant="ghost" size="sm" aria-label="Go next">
        Next
      </Barrel.Button>
    );
    expect(screen.getByRole('link', { name: 'Go next' })).toBeTruthy();
  });

  it('renders icon-only Button with aria label', () => {
    render(
      <Barrel.Button iconOnly ariaLabel="Close dialog">
        ×
      </Barrel.Button>
    );
    expect(screen.getByRole('button', { name: 'Close dialog' })).toBeTruthy();
  });

  it('renders Card from barrel with semantic tags and props', () => {
    render(
      <Barrel.Card as="article" aria-label="Summary" data-testid="card" className="extra">
        Card content
      </Barrel.Card>
    );
    const card = screen.getByTestId('card');
    expect(card.tagName).toBe('ARTICLE');
    expect(card.getAttribute('aria-label')).toBe('Summary');
  });

  it('renders Badge variants and sizes', () => {
    render(
      <Barrel.Badge tone="success" size="md" wrap>
        OK
      </Barrel.Badge>
    );
    expect(screen.getByText('OK')).toBeTruthy();
    cleanup();
    render(<Barrel.Badge tone="danger">Fail</Barrel.Badge>);
    expect(screen.getByText('Fail')).toBeTruthy();
  });

  it('renders EmptyNote with custom action slots', () => {
    render(
      <Barrel.EmptyNote action={<button type="button">Create</button>}>
        Nothing yet
      </Barrel.EmptyNote>
    );
    expect(screen.getByText('Nothing yet')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create' })).toBeTruthy();
    cleanup();
    render(<Barrel.EmptyNote> </Barrel.EmptyNote>);
    expect(screen.getByText('Nothing here yet.')).toBeTruthy();
  });

  it('renders ErrorNote with retry', () => {
    const onRetry = vi.fn();
    render(<Barrel.ErrorNote onRetry={onRetry}>Boom</Barrel.ErrorNote>);
    expect(screen.getByText('Boom')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    cleanup();
    render(<Barrel.ErrorNote>{['', '  ']}</Barrel.ErrorNote>);
    expect(screen.getByText('Something went wrong. Please try again.')).toBeTruthy();
  });

  it('renders Skeleton decorative and labeled variants', () => {
    render(<Barrel.Skeleton decorative rows={2} />);
    expect(screen.queryByRole('status')).toBeNull();
    cleanup();
    render(<Barrel.Skeleton rows={2} ariaLabel="Loading table" />);
    expect(screen.getByRole('status', { name: 'Loading table' })).toBeTruthy();
  });

  it('renders PageHeader and AdminPageShell with related links', () => {
    render(
      <MemoryRouter>
        <Barrel.AdminPageShell
          title="Overview"
          description="Summary"
          relatedLinks={[{ label: 'Docs', to: '/docs' }]}
          relatedLabel="Related"
        >
          <p>Body</p>
        </Barrel.AdminPageShell>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeTruthy();
    expect(screen.getByText('Summary')).toBeTruthy();
    expect(screen.getByText('Body')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Docs' })).toBeTruthy();
  });

  it('renders PageHeader standalone with avatar and actions', () => {
    render(
      <Barrel.PageHeader
        title="Head"
        description="Desc"
        avatar={<span>AV</span>}
        actions={<button type="button">Act</button>}
      />
    );
    expect(screen.getByRole('heading', { name: 'Head' })).toBeTruthy();
    expect(screen.getByText('AV')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Act' })).toBeTruthy();
  });

  it('renders Input and Textarea from barrel', () => {
    render(<Barrel.Input aria-label="Title" defaultValue="hello" />);
    expect(screen.getByLabelText('Title')).toBeTruthy();
    cleanup();
    render(<Barrel.Textarea value="" onChange={() => {}} aria-label="Notes" />);
    expect(screen.getByLabelText('Notes')).toBeTruthy();
  });

  it('renders ClearableInput and clears the value', () => {
    const onChange = vi.fn();
    render(<Barrel.ClearableInput value="abc" onChange={onChange} aria-label="Filter" />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear Filter' }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('hides ClearableInput clear button when empty or disabled', () => {
    const onChange = vi.fn();
    render(<Barrel.ClearableInput value="" onChange={onChange} aria-label="Filter" />);
    expect(screen.queryByRole('button', { name: 'Clear Filter' })).toBeNull();
    cleanup();
    render(<Barrel.ClearableInput value="abc" onChange={onChange} aria-label="Filter" disabled />);
    expect(screen.queryByRole('button', { name: 'Clear Filter' })).toBeNull();
  });

  it('renders Select with label and error', () => {
    render(
      <Barrel.Select
        value="a"
        onChange={vi.fn()}
        options={[
          { value: 'a', label: 'Alpha' },
          { value: '', label: 'None' },
        ]}
        label="Choice"
        error="Required"
      />
    );
    expect(screen.getByText('Choice')).toBeTruthy();
    expect(screen.getByText('Required')).toBeTruthy();
    expect(screen.getByRole('combobox')).toBeTruthy();
  });

  it('renders DateInput wrapper', () => {
    render(
      <Barrel.DateInput
        id="date"
        name="date"
        value="2026-01-15"
        onChange={vi.fn()}
        aria-label="Start date"
      />
    );
    expect(screen.getByLabelText('Start date')).toBeTruthy();
  });
});
