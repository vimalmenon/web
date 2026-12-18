import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('./helios', () => ({
  API_BASE: 'https://focus.test',
  apiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

import {
  INTEGRATIONS_URL,
  configureIntegration,
  connectIntegration,
  createIntegration,
  deleteIntegration,
  disconnectIntegration,
  integrationsClient,
  listIntegrations,
  testIntegration,
  updateIntegration,
  type Integration,
  type IntegrationCreateInput,
  type IntegrationListResponse,
  type IntegrationTestResult,
} from './integrations';

const telegram: Integration = {
  id: 'telegram',
  name: 'Telegram',
  type: 'telegram',
  description: 'Telegram bot notification channel',
  enabled: false,
  config: { chat_id: '-100123' },
  created_at: '2026-12-01T00:00:00+00:00',
  updated_at: '2026-12-02T00:00:00+00:00',
  updated_by: 'admin@example.com',
};

const webpush: Integration = {
  id: 'webpush',
  name: 'Web Push',
  type: 'webpush',
  description: 'Browser web-push notifications for admins',
  enabled: true,
  config: {},
  created_at: null,
  updated_at: null,
  updated_by: null,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('listIntegrations', () => {
  it('GETs /api/v1/integrations and unwraps IntegrationListResponse items', async () => {
    const payload: IntegrationListResponse = { items: [webpush, telegram] };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await listIntegrations();

    expect(result).toEqual([webpush, telegram]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/integrations');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      headers: { 'Content-Type': 'application/json' },
    });
    expect(result[1].enabled).toBe(false);
    expect(result[1].updated_by).toBe('admin@example.com');
  });

  it('returns an empty array when items is empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
    );

    await expect(listIntegrations()).resolves.toEqual([]);
  });

  it('uses the backend detail string on non-ok responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ detail: 'Clio down' }), { status: 502 }))
    );

    await expect(listIntegrations()).rejects.toThrow('Clio down');
  });

  it('falls back to the status when the error body has no detail', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })));

    await expect(listIntegrations()).rejects.toThrow('Failed to load integrations: 500');
  });
});

describe('createIntegration', () => {
  it('POSTs the snake_case create payload and returns the stored record', async () => {
    const input: IntegrationCreateInput = {
      id: 'slack',
      name: 'Slack',
      type: 'webhook',
      description: 'Slack alerts',
      enabled: true,
      config: { webhook_url: 'https://hooks.example.test/abc' },
    };
    const created: Integration = {
      ...telegram,
      ...input,
      name: 'Slack',
      type: 'webhook',
      description: 'Slack alerts',
      enabled: true,
      config: input.config ?? {},
      updated_by: 'admin@example.com',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(created), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await createIntegration(input);

    expect(result).toEqual(created);
    expect(fetchMock.mock.calls[0][0]).toBe(INTEGRATIONS_URL);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual(input);
  });

  it('throws on a non-ok create response', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify({ detail: 'bad config' }), { status: 422 }))
    );

    await expect(createIntegration({ id: 'slack' })).rejects.toThrow('bad config');
  });
});

describe('updateIntegration', () => {
  it('PATCHes /api/v1/integrations/{id} with the update payload', async () => {
    const updated: Integration = { ...telegram, enabled: true };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(updated), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await updateIntegration('telegram', { enabled: true });

    expect(result).toEqual(updated);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/integrations/telegram');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'PATCH' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({ enabled: true });
  });

  it('URL-encodes integration ids and surfaces 404 detail', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ detail: 'unknown integration: my/id' }), { status: 404 })
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(updateIntegration('my/id', { enabled: false })).rejects.toThrow(
      'unknown integration: my/id'
    );
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/integrations/my%2Fid');
  });
});

describe('deleteIntegration', () => {
  it('DELETEs /api/v1/integrations/{id} and resolves on 204', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteIntegration('email')).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/integrations/email');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'DELETE' });
  });

  it('throws with the status fallback when delete fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })));

    await expect(deleteIntegration('missing')).rejects.toThrow('Failed to delete integration: 404');
  });
});

describe('testIntegration', () => {
  it('POSTs /api/v1/integrations/{id}/test and returns IntegrationTestResponse', async () => {
    const result: IntegrationTestResult = {
      integration_id: 'webpush',
      success: true,
      message: 'Web Push test notification: 1 sent, 0 failed',
      details: { sent: 1, failed: 0 },
      tested_at: '2026-12-18T18:30:00+00:00',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(result), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const tested = await testIntegration('webpush');

    expect(tested).toEqual(result);
    expect(fetchMock.mock.calls[0][0]).toBe('https://focus.test/api/v1/integrations/webpush/test');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    expect(tested.integration_id).toBe('webpush');
    expect(tested.tested_at).toBe('2026-12-18T18:30:00+00:00');
  });

  describe('integrations client', () => {
    it('connects with the same POST request and result as createIntegration', async () => {
      const input: IntegrationCreateInput = { id: telegram.id, config: telegram.config };
      const fetchMock = vi
        .fn()
        .mockImplementation(async () => new Response(JSON.stringify(telegram), { status: 201 }));
      vi.stubGlobal('fetch', fetchMock);

      await expect(connectIntegration(input)).resolves.toEqual(telegram);
      await expect(createIntegration(input)).resolves.toEqual(telegram);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0]).toEqual(fetchMock.mock.calls[1]);
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        'https://focus.test/api/v1/integrations',
        expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
      );
    });

    it('PATCHes /api/v1/integrations/i1 and returns the configured record', async () => {
      const input = { enabled: true };
      const updated: Integration = { ...telegram, id: 'i1', ...input };
      const fetchMock = vi
        .fn()
        .mockResolvedValue(new Response(JSON.stringify(updated), { status: 200 }));
      vi.stubGlobal('fetch', fetchMock);

      await expect(configureIntegration('i1', input)).resolves.toEqual(updated);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://focus.test/api/v1/integrations/i1',
        expect.objectContaining({ method: 'PATCH', body: JSON.stringify(input) })
      );
    });

    it('DELETEs /api/v1/integrations/i1 and resolves on 204', async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
      vi.stubGlobal('fetch', fetchMock);

      await expect(disconnectIntegration('i1')).resolves.toBeUndefined();
      expect(fetchMock).toHaveBeenCalledWith(
        'https://focus.test/api/v1/integrations/i1',
        expect.objectContaining({ method: 'DELETE' })
      );
    });

    it('exposes the named operations', () => {
      expect(integrationsClient).toEqual({
        list: listIntegrations,
        connect: connectIntegration,
        configure: configureIntegration,
        test: testIntegration,
        disconnect: disconnectIntegration,
      });
    });
  });

  it('throws on a non-ok test response', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ detail: 'Clio write failed' }), { status: 502 })
        )
    );

    await expect(testIntegration('telegram')).rejects.toThrow('Clio write failed');
  });
});
