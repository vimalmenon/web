import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_BASE } from './helios';
import { createFeature, statusTone, FEATURE_STATUSES, normalizeScope } from './features';

vi.mock('aws-amplify/auth', () => ({ fetchAuthSession: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('statusTone', () => {
  it('maps feature statuses to tones', () => {
    expect(statusTone('live')).toBe('success');
    expect(statusTone('beta')).toBe('info');
    expect(statusTone('planned')).toBe('warning');
    expect(statusTone('deprecated')).toBe('neutral');
  });

  it('returns neutral for unknown statuses', () => {
    expect(statusTone('anything-else')).toBe('neutral');
  });
});

describe('FEATURE_STATUSES', () => {
  it('contains all feature statuses', () => {
    expect(FEATURE_STATUSES).toEqual(['live', 'beta', 'planned', 'deprecated']);
  });
});

describe('normalizeScope', () => {
  it('returns Unscoped for null', () => {
    expect(normalizeScope(null)).toBe('Unscoped');
  });

  it('returns Unscoped for undefined', () => {
    expect(normalizeScope(undefined)).toBe('Unscoped');
  });

  it('returns Unscoped for an empty string', () => {
    expect(normalizeScope('')).toBe('Unscoped');
  });

  it('returns Unscoped for a whitespace-only string', () => {
    expect(normalizeScope('   ')).toBe('Unscoped');
  });

  it('trims and returns a populated scope', () => {
    expect(normalizeScope('  Oracle  ')).toBe('Oracle');
  });
});

describe('createFeature', () => {
  it('posts a feature without a scope field when scope is empty', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ key: 'billing', name: 'Billing' }));
    vi.stubGlobal('fetch', fetchMock);
    await createFeature({ key: 'billing', name: 'Billing', scope: '   ' });
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/features`,
      expect.objectContaining({ method: 'POST' })
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body).toEqual({ key: 'billing', name: 'Billing' });
    expect(body).not.toHaveProperty('scope');
  });

  it('posts a trimmed scope when provided and rejects on failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ key: 'seo', name: 'SEO' }));
    vi.stubGlobal('fetch', fetchMock);
    await createFeature({ key: 'seo', name: 'SEO', scope: '  Oracle  ' });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.scope).toBe('Oracle');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 502 })));
    await expect(createFeature({ key: 'seo', name: 'SEO' })).rejects.toThrow(
      'Feature create failed: 502'
    );
  });
});
