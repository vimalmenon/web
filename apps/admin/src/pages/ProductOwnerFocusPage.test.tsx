import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ProductOwnerFocusPage from './ProductOwnerFocusPage';
import { listFocusAreas } from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  listFocusAreas: vi.fn(),
  addFocusArea: vi.fn(),
  activateFocusArea: vi.fn(),
  deleteFocusArea: vi.fn(),
  clearActiveFocus: vi.fn(),
}));

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listFocusAreas).mockResolvedValue({
    focuses: ['Feature A'],
    active: 'Feature A',
    features: {},
  });
});

describe('ProductOwnerFocusPage', () => {
  it('shows the Product Owner portrait with an initials fallback', async () => {
    render(
      <MemoryRouter>
        <ProductOwnerFocusPage />
      </MemoryRouter>
    );

    const portrait = screen.getByRole('img', { name: 'Product Owner portrait' });
    expect(portrait.getAttribute('src')).toBe('/avatars/product-owner.jpg');

    fireEvent.error(portrait);

    expect(screen.queryByAltText('Product Owner portrait')).toBeNull();
    expect(screen.getByRole('img', { name: 'Product Owner portrait' }).textContent).toBe('PO');
    await screen.findByText('Focus areas (categories)');
  });

  it('renders heading and active focus', async () => {
    render(
      <MemoryRouter>
        <ProductOwnerFocusPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Focus areas (categories)')).toBeTruthy();
    expect(screen.getAllByText('Feature A').length).toBeGreaterThan(0);
  });

  it('renders the empty state', async () => {
    vi.mocked(listFocusAreas).mockResolvedValue({ focuses: [], active: null, features: {} });

    render(
      <MemoryRouter>
        <ProductOwnerFocusPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No focus areas yet.')).toBeTruthy();
  });

  it('renders the error state', async () => {
    vi.mocked(listFocusAreas).mockRejectedValue(new Error('Failed to load'));

    render(
      <MemoryRouter>
        <ProductOwnerFocusPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Could not load focus areas.')).toBeTruthy();
  });
});
