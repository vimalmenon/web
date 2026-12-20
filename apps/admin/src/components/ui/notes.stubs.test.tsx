import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { EmptyNote, ErrorNote, PageHeader } from './index';

afterEach(cleanup);

describe('PageHeader, EmptyNote, and ErrorNote accessible stubs', () => {
  it('PageHeader exposes a level-1 heading and optional description', () => {
    render(<PageHeader title="Grooming queue" description="Stories awaiting grooming." />);

    expect(screen.getByRole('heading', { level: 1, name: 'Grooming queue' })).toBeTruthy();
    expect(screen.getByText('Stories awaiting grooming.')).toBeTruthy();
  });

  it('EmptyNote exposes a status role with its accessible message', () => {
    render(<EmptyNote>No stories awaiting grooming right now.</EmptyNote>);

    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('No stories awaiting grooming right now.');
  });

  it('ErrorNote exposes an alert role with its accessible message and optional retry', () => {
    render(<ErrorNote>Could not load the backlog.</ErrorNote>);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could not load the backlog.');
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('ErrorNote exposes a labelled retry action when recovery is available', () => {
    render(<ErrorNote onRetry={() => undefined}>Could not load the backlog.</ErrorNote>);

    expect(screen.getByRole('alert').textContent).toContain('Could not load the backlog.');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });
});
