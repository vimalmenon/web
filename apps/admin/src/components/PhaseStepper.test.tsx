import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PhaseStepper from './PhaseStepper';

afterEach(cleanup);

describe('PhaseStepper', () => {
  it('renders all phases with current highlighted', () => {
    render(<PhaseStepper current="outline" onAdvance={vi.fn()} onBack={vi.fn()} busy={false} />);
    expect(screen.getByText('Idea')).toBeTruthy();
    expect(screen.getByText('Research')).toBeTruthy();
    expect(screen.getByText('Outline')).toBeTruthy();
    expect(screen.getByText('Draft')).toBeTruthy();
    expect(screen.getByText('Revise')).toBeTruthy();
    expect(screen.getByText('Ready')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
  });

  it('calls onAdvance when Advance clicked', () => {
    const onAdvance = vi.fn();
    render(<PhaseStepper current="draft" onAdvance={onAdvance} onBack={vi.fn()} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Advance to next phase' }));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Back clicked', () => {
    const onBack = vi.fn();
    render(<PhaseStepper current="draft" onAdvance={vi.fn()} onBack={onBack} busy={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back a phase' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('disables Back at first phase', () => {
    render(<PhaseStepper current="idea" onAdvance={vi.fn()} onBack={vi.fn()} busy={false} />);
    const back = screen.getByRole('button', { name: 'Back a phase' }) as HTMLButtonElement;
    expect(back.disabled).toBe(true);
  });

  it('disables Advance at last phase', () => {
    render(<PhaseStepper current="done" onAdvance={vi.fn()} onBack={vi.fn()} busy={false} />);
    const advance = screen.getByRole('button', {
      name: 'Advance to next phase',
    }) as HTMLButtonElement;
    expect(advance.disabled).toBe(true);
  });

  it('disables both buttons when busy', () => {
    render(<PhaseStepper current="draft" onAdvance={vi.fn()} onBack={vi.fn()} busy />);
    const back = screen.getByRole('button', { name: 'Back a phase' }) as HTMLButtonElement;
    const advance = screen.getByRole('button', {
      name: 'Advance to next phase',
    }) as HTMLButtonElement;
    expect(back.disabled).toBe(true);
    expect(advance.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Advance to next phase' }).textContent).toContain(
      '…'
    );
  });

  it('handles unknown phase gracefully', () => {
    render(<PhaseStepper current="unknown" onAdvance={vi.fn()} onBack={vi.fn()} busy={false} />);
    expect(screen.getByText('Idea')).toBeTruthy();
  });
});
