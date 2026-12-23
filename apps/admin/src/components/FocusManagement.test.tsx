import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import FocusManagement from './FocusManagement';
import {
  activateFocusArea,
  addFocusArea,
  clearActiveFocus,
  deleteFocusArea,
  deriveFocusAreas,
  listFocusAreas,
  type FocusAreas,
} from '../lib/oracle';
import { getFeatures } from '../lib/features';

vi.mock('../lib/oracle', () => ({
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  clearActiveFocus: vi.fn(),
  deriveFocusAreas: vi.fn(),
}));

vi.mock('../lib/features', () => ({
  getFeatures: vi.fn(),
}));

function pendingFocusAreas() {
  let resolve!: (areas: FocusAreas) => void;
  const promise = new Promise<FocusAreas>((complete) => {
    resolve = complete;
  });
  return { promise, resolve };
}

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
    const select = screen.getByRole('combobox', { name: 'Focus feature (optional)' });
    fireEvent.change(screen.getByLabelText('Focus area name'), {
      target: { value: 'Feature D' },
    });
    const user = userEvent.setup();
    await user.click(select);
    const feature = await screen.findByRole('option', { name: 'Product Owner' });
    expect(screen.getAllByRole('option').length).toBeGreaterThan(1);
    await user.click(feature);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(addFocusArea).toHaveBeenCalledWith('Feature D', 'Product Owner', 'admin');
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

    expect(activateFocusArea).toHaveBeenCalledWith('Feature B', undefined, 'admin');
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
      expect(addFocusArea).toHaveBeenCalledWith('Feature C', null, 'admin');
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

    expect(deleteFocusArea).toHaveBeenCalledWith('Feature B', 'admin');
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

    expect(clearActiveFocus).toHaveBeenCalledWith('admin');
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
      expect(addFocusArea).toHaveBeenCalledWith('Feature', null, 'admin');
    });
  });

  it('loads and isolates the selected profile, preserving an explicit selection on prop updates', async () => {
    const profiles = [{ name: 'admin', label: 'Admin' }, { name: 'work' }];
    vi.mocked(listFocusAreas).mockImplementation(async (profile) => ({
      focuses: [profile === 'work' ? 'Work focus' : 'Admin focus'],
      active: null,
      features: {},
    }));
    vi.mocked(addFocusArea).mockResolvedValue({
      focuses: ['Work focus', 'New focus'],
      active: null,
      features: {},
    });
    const { rerender } = render(<FocusManagement profiles={profiles} activeProfile="admin" />);
    await screen.findByRole('button', { name: 'Admin focus' });
    const select = screen.getByRole('combobox', { name: 'Focus profile' });
    expect(select).toHaveTextContent('Admin');
    const user = userEvent.setup();
    await user.click(select);
    expect(screen.getByRole('option', { name: 'Admin', selected: true })).toBeVisible();
    await user.click(screen.getByRole('option', { name: 'work' }));
    expect(screen.queryByRole('button', { name: 'Admin focus' })).toBeNull();
    await screen.findByRole('button', { name: 'Work focus' });
    expect(listFocusAreas).toHaveBeenLastCalledWith('work');
    fireEvent.change(screen.getByLabelText('Focus area name'), { target: { value: 'New focus' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    await screen.findByRole('button', { name: 'New focus' });
    expect(addFocusArea).toHaveBeenCalledWith('New focus', null, 'work');

    await chooseSelectOption(select, 'Admin');
    await screen.findByRole('button', { name: 'Admin focus' });
    expect(listFocusAreas).toHaveBeenLastCalledWith('admin');
    expect(screen.queryByRole('button', { name: 'Work focus' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'New focus' })).toBeNull();

    rerender(<FocusManagement profiles={[...profiles]} activeProfile="work" />);
    expect(select).toHaveTextContent('Admin');
    expect(listFocusAreas).toHaveBeenCalledTimes(3);
  });

  it('switches to the active profile when profiles arrive and ignores stale initial results', async () => {
    const initial = pendingFocusAreas();
    vi.mocked(listFocusAreas)
      .mockReturnValueOnce(initial.promise)
      .mockResolvedValueOnce({ focuses: ['Work focus'], active: null, features: {} });
    const { rerender } = render(<FocusManagement />);
    rerender(
      <FocusManagement profiles={[{ name: 'admin' }, { name: 'work' }]} activeProfile="work" />
    );
    await screen.findByRole('button', { name: 'Work focus' });

    await act(async () => {
      initial.resolve({ focuses: ['Stale focus'], active: null, features: {} });
    });
    expect(listFocusAreas).toHaveBeenNthCalledWith(1, 'admin');
    expect(listFocusAreas).toHaveBeenNthCalledWith(2, 'work');
    expect(screen.getByRole('button', { name: 'Work focus' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Stale focus' })).toBeNull();
  });

  it('displays inherited fallback and version and disables deletion until deriving own focuses', async () => {
    const fallback = { focuses: ['Global focus'], active: null, features: {} };
    vi.mocked(listFocusAreas).mockResolvedValue({
      ...fallback,
      inherited: true,
      version: 0,
      fallback,
    });
    const derived = pendingFocusAreas();
    vi.mocked(deriveFocusAreas).mockReturnValue(derived.promise);
    render(<FocusManagement profiles={[{ name: 'admin' }]} />);

    expect(await screen.findByText(/^Using the global fallback focus areas/)).toBeTruthy();
    expect(screen.getByText('Global fallback (1)')).toBeTruthy();
    expect(screen.getByText('v0')).toBeTruthy();
    const remove = screen.getByRole<HTMLButtonElement>('button', { name: 'Delete Global focus' });
    expect(remove.disabled).toBe(true);
    expect(remove.title).toBe('Inherited from global fallback; add a profile focus first');

    const derive = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Derive focuses from business intent',
    });
    fireEvent.click(derive);
    expect(deriveFocusAreas).toHaveBeenCalledWith('admin');
    expect(derive.textContent).toBe('Deriving…');
    expect(derive.disabled).toBe(true);
    const select = screen.getByRole('combobox', { name: 'Focus profile' });
    expect(select).toBeDisabled();
    expect(select).toHaveTextContent('Admin');
    await userEvent.setup().click(select);
    expect(screen.queryByRole('option')).toBeNull();
    derived.resolve({
      focuses: ['Derived focus'],
      active: 'Derived focus',
      features: {},
      inherited: false,
      version: 1,
      fallback,
    });

    expect(
      (await screen.findByRole('button', { name: 'Derived focus' })).getAttribute('aria-pressed')
    ).toBe('true');
    expect(screen.getByText('v1')).toBeTruthy();
    expect(screen.queryByText(/^Using the global fallback focus areas/)).toBeNull();
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Delete Derived focus' }).disabled
    ).toBe(false);
    expect(derive.disabled).toBe(false);
  });

  it('shows a derivation error without removing the current focuses', async () => {
    vi.mocked(deriveFocusAreas).mockRejectedValue(new Error('Could not derive focus areas'));
    render(<FocusManagement activeProfile="work" />);
    await screen.findByRole('button', { name: 'Feature A' });

    const derive = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Derive focuses from business intent',
    });
    fireEvent.click(derive);

    expect(await screen.findByText('Could not derive focus areas')).toBeTruthy();
    expect(deriveFocusAreas).toHaveBeenCalledWith('work');
    expect(screen.getByRole('button', { name: 'Feature A' })).toBeTruthy();
    expect(derive.disabled).toBe(false);
  });
});
