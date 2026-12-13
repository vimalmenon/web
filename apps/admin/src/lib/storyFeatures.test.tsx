import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://x',
  apiHeaders: vi.fn(async () => ({})),
}));

import { getStoryFeatures, useStoryFeatures } from './storyFeatures';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getStoryFeatures', () => {
  it('returns the unwrapped mapping', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          mapping: { 'COM-1': 'Oracle', 'COM-2': 'Wiki' },
        }),
      })
    );

    await expect(getStoryFeatures()).resolves.toEqual({
      'COM-1': 'Oracle',
      'COM-2': 'Wiki',
    });
  });

  it('rejects on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));

    await expect(getStoryFeatures()).rejects.toThrow('Story features request failed: 503');
  });
});

describe('useStoryFeatures', () => {
  it('loads features for a consumer', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ mapping: { 'COM-1': 'Oracle' } }),
      })
    );

    function Consumer() {
      const { loading, error, featureFor } = useStoryFeatures();
      return <div>{loading ? 'loading' : `${error}:${featureFor('COM-1') ?? 'none'}`}</div>;
    }

    render(<Consumer />);
    expect(await screen.findByText('false:Oracle')).toBeTruthy();
  });
});
