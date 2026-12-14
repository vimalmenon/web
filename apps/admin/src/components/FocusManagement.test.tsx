import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusManagement from './FocusManagement';
import {
  activateFocusArea,
  addFocusArea,
  clearActiveFocus,
  deleteFocusArea,
  listFocusAreas,
} from '../lib/oracle';
import { getFeatures } from '../lib/features';

vi.mock('../lib/oracle', () => ({
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  clearActiveFocus: vi.fn(),
}));

vi.mock('../lib/features', () => ({
  getFeatures: vi.fn(),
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
      features: {},
    });
    vi.mocked(getFeatures).mockResolvedValue([
      {
        key: 'product-owner',
        name: 'Product Owner',
        description: '',
        status: 'live',
        owning_agent: 'Product Owner',
        canonical_feature_key: 'Product Owner',
        aliases: [],
        docs_slug: null,
        docs_title: null,
        routes: [],
        api_endpoints: [],
        done: 0,
        total: 0,
        last_updated: null,
        source: 'auto',
      },
      {
        key: 'oracle',
        name: 'Oracle',
        description: '',
        status: 'live',
        owning_agent: 'Business Oracle',
        canonical_feature_key: 'Oracle',
        aliases: [],
        docs_slug: null,
        docs_title: null,
        routes: [],
        api_endpoints: [],
        done: 0,
        total: 0,
        last_updated: null,
        source: 'auto',
      },
    ]);
  });

  it('sends the selected canonical feature when adding a focus area', async () => {
    vi.mocked(addFocusArea).mockResolvedValue({
      focuses: ['Feature A', 'Feature B', 'Feature D'],
      active: 'Feature A',
      features: { 'Feature D': 'Product Owner' },
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    // wait for the feature picker options to load
    const select = (await screen.findByLabelText('Focus feature (optional)')) as HTMLSelectElement;
    await waitFor(() => {
      expect(select.querySelectorAll('option').length).toBeGreaterThan(1);
    });
    fireEvent.change(screen.getByLabelText('Focus area name'), {
      target: { value: 'Feature D' },
    });
    fireEvent.change(select, { target: { value: 'Product Owner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addFocusArea).toHaveBeenCalledWith('Feature D', 'Product Owner');
    });
  });

  it('shows a mapped feature badge for the active focus', async () => {
    vi.mocked(listFocusAreas).mockResolvedValue({
      focuses: ['Feature A', 'Feature B'],
      active: 'Feature A',
      features: { 'Feature A': 'Product Owner' },
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    expect(screen.getAllByText('Product Owner').length).toBeGreaterThan(0);
  });

  it('shows a warning badge when the active focus has no mapped feature', async () => {
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    expect(screen.getByText('No feature mapped')).toBeTruthy();
  });

  it('renders the focus areas and marks the active one', async () => {
    render(<FocusManagement />);

    const activeButton = await screen.findByRole('button', {
      name: 'Feature A',
    });
    const inactiveButton = screen.getByRole('button', { name: 'Feature B' });

    expect(activeButton.getAttribute('aria-pressed')).toBe('true');
    expect(inactiveButton.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Inactive').length).toBeGreaterThan(0);
  });

  it('activates a focus area and updates the pressed state', async () => {
    vi.mocked(activateFocusArea).mockResolvedValue({
      focuses: ['Feature A', 'Feature B'],
      active: 'Feature B',
      features: {},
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
      features: {},
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    const input = screen.getByLabelText('Focus area name');
    fireEvent.change(input, { target: { value: '  Feature C  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addFocusArea).toHaveBeenCalledWith('Feature C', null);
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

  it('deletes a focus area and removes its row', async () => {
    vi.mocked(deleteFocusArea).mockResolvedValue({
      focuses: ['Feature A'],
      active: 'Feature A',
      features: {},
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Feature B' }));

    expect(deleteFocusArea).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirm delete Feature B' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete Feature B' }));

    expect(deleteFocusArea).toHaveBeenCalledWith('Feature B');
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Feature B' })).toBeFalsy();
    });
  });

  it('clears the active highlight when deleting the active focus', async () => {
    vi.mocked(deleteFocusArea).mockResolvedValue({
      focuses: ['Feature B'],
      active: null,
      features: {},
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    fireEvent.click(screen.getByRole('button', { name: 'Delete Feature A' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete Feature A' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Feature B' }).getAttribute('aria-pressed')).toBe(
        'false'
      );
    });
  });

  it('clears the active focus', async () => {
    vi.mocked(clearActiveFocus).mockResolvedValue({
      focuses: ['Feature A', 'Feature B'],
      active: null,
      features: {},
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Clear active focus' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear active focus' }));

    expect(clearActiveFocus).not.toHaveBeenCalled();
    expect(screen.getByText('Confirm clear active focus?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm clear active focus?' }));

    expect(clearActiveFocus).toHaveBeenCalled();
    await waitFor(() => {
      expect(
        screen
          .getAllByRole('button')
          .some((button) => button.getAttribute('aria-pressed') === 'true')
      ).toBe(false);
    });
  });

  it('warns about near-duplicate focus names without blocking add', async () => {
    vi.mocked(addFocusArea).mockResolvedValue({
      focuses: ['Feature A', 'Feature'],
      active: 'Feature',
      features: {},
    });
    render(<FocusManagement />);

    await screen.findByRole('button', { name: 'Feature A' });
    const input = screen.getByLabelText('Focus area name');
    fireEvent.change(input, { target: { value: 'Feature' } });

    expect(screen.getByText(/similar to 'Feature A'/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addFocusArea).toHaveBeenCalledWith('Feature', null);
    });
  });
});
