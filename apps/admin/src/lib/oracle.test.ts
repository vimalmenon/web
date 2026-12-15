import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

import {
  activateProfile,
  clearActiveFocus,
  cloneProfile,
  deleteFocusArea,
  listProfiles,
} from './oracle';

describe('Oracle focus area actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
        )
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('deleteFocusArea sends a DELETE request with the focus name', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await deleteFocusArea('Growth');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('DELETE');
    expect(JSON.parse(String(request.body))).toEqual({ name: 'Growth' });
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('deleteFocusArea surfaces the backend detail on non-ok responses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: "Focus 'Growth' does not exist" }), { status: 400 })
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow("Focus 'Growth' does not exist");
  });

  it('deleteFocusArea uses a generic error when no detail is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteFocusArea('Growth')).rejects.toThrow('Failed to delete focus area: 500');
  });

  it('clearActiveFocus sends a POST request without a body', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ focuses: ['Admin'], active: null }), { status: 200 })
      );
    vi.stubGlobal('fetch', fetchMock);

    const result = await clearActiveFocus();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/focus-areas/clear');
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(request.body).toBeUndefined();
    expect(result).toEqual({ focuses: ['Admin'], active: null });
  });

  it('clearActiveFocus throws a generic error on non-ok responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(clearActiveFocus()).rejects.toThrow('Failed to clear active focus: 502');
  });
});

describe('Oracle scope profile client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('listProfiles GETs profiles and returns the response shape', async () => {
    const response = {
      items: [
        {
          name: 'completeautomate',
          label: 'Complete Automate',
          scope_text: 'Automate everything.',
          in_scope: ['automation'],
          out_of_scope: ['manual work'],
          created_at: null,
          updated_at: '2026-01-01T00:00:00Z',
        },
      ],
      active_profile: 'completeautomate',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await listProfiles();

    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/oracle/scope/profiles');
    expect(result).toEqual(response);
  });

  it('activateProfile POSTs the profile name and returns the activated profile', async () => {
    const response = {
      active_profile: 'completeautomate',
      scope_version: 3,
      profile: {
        name: 'completeautomate',
        label: 'Complete Automate',
        scope_text: 'Automate everything.',
        in_scope: ['automation'],
        out_of_scope: ['manual work'],
        created_at: null,
        updated_at: '2026-01-01T00:00:00Z',
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await activateProfile('completeautomate');

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/completeautomate/activate'
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(result).toEqual(response);
  });

  it('listProfiles throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(listProfiles()).rejects.toThrow('502');
  });

  it('activateProfile throws on a non-ok response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 502 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(activateProfile('completeautomate')).rejects.toThrow('502');
  });

  it('cloneProfile POSTs the new name and returns the cloned profile', async () => {
    const response = {
      name: 'admin-copy',
      label: 'Admin',
      scope_text: 'Admin scope',
      in_scope: ['admin console'],
      out_of_scope: ['finance'],
      created_at: null,
      updated_at: '2026-01-01T00:00:00Z',
      source_profile_id: 'admin',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(response), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await cloneProfile('admin', { name: 'admin-copy' });

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://focus.test/api/v1/oracle/scope/profiles/admin/clone'
    );
    const request = fetchMock.mock.calls[0][1] as RequestInit;
    expect(request.method).toBe('POST');
    expect(JSON.parse(String(request.body))).toEqual({ name: 'admin-copy' });
    expect(result).toEqual(response);
  });

  it('cloneProfile surfaces the field-level detail on a 400', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          detail: { field: 'name', message: 'profile admin-copy already exists' },
        }),
        { status: 400 }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(cloneProfile('admin', { name: 'admin-copy' })).rejects.toThrow(
      'profile admin-copy already exists'
    );
  });
});
