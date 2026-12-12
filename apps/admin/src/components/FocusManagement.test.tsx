import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusManagement from './FocusManagement';
import { activateFocusArea, addFocusArea, listFocusAreas } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
}));

describe('FocusManagement', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: ['Feature A', 'Feature B'],
      active: 'Feature A',
    });
  });

  it('renders the focus areas and marks the active one', async () => {
    render(<FocusManagement />);

    const activeButton = await screen.findByRole('button', {
      name: 'Feature A',
    });
    const inactiveButton = screen.getByRole('button', { name: 'Feature B' });

    expect(activeButton.getAttribute('aria-pressed')).toBe('true');
    expect(inactiveButton.getAttribute('aria-pressed')).toBe('false');
  });

  it('activates a focus area and updates the pressed state', async () => {
    vi.mocked(activateFocusArea).mockResolvedValue({
      focuses: ['Feature A', 'Feature B'],
      active: 'Feature B',
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.click(screen.getByRole('button', { name: 'Feature B' }));

    expect(activateFocusArea).toHaveBeenCalledWith('Feature B');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Feature B' }).getAttribute('aria-pressed')).toBe(
        'true'
      );
    });
  });

  it('shows an error and does not add an empty focus name', async () => {
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.change(screen.getByLabelText('Focus area name'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Focus name is required.')).toBeTruthy();
    expect(addFocusArea).not.toHaveBeenCalled();
  });

  it('shows an error and does not add a duplicate focus name', async () => {
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.change(screen.getByLabelText('Focus area name'), {
      target: { value: 'feature a' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText("Focus 'feature a' already exists.")).toBeTruthy();
    expect(addFocusArea).not.toHaveBeenCalled();
  });

  it('adds a trimmed focus name and clears the input', async () => {
    vi.mocked(addFocusArea).mockResolvedValue({
      focuses: ['Feature A', 'Feature B', 'Feature C'],
      active: 'Feature C',
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    const input = screen.getByLabelText('Focus area name');
    fireEvent.change(input, { target: { value: '  Feature C  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addFocusArea).toHaveBeenCalledWith('Feature C');
      expect((input as HTMLInputElement).value).toBe('');
    });
  });

  it('shows activation errors without changing the active focus', async () => {
    vi.mocked(activateFocusArea).mockRejectedValue(new Error('Failed to activate focus area: 502'));
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.click(screen.getByRole('button', { name: 'Feature B' }));

    expect(await screen.findByText('Failed to activate focus area: 502')).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Feature A' }).getAttribute('aria-pressed')).toBe(
        'true'
      );
    });
  });
});
