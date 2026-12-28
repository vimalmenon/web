import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getApiKeys,
  getGlobalDefault,
  getLLMConfigs,
  getLLMProviders,
  testLLMConnection,
} from './llmConfig';

vi.mock('./helios', () => ({
  API_BASE: 'http://test',
  apiHeaders: vi.fn().mockResolvedValue({}),
}));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('llmConfig API client', () => {
  it('getLLMProviders fetches providers', async () => {
    const providers = { deepseek: ['deepseek-chat'], alibaba: ['qwen-plus'] };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(providers));

    const result = await getLLMProviders();
    expect(result).toEqual(providers);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/providers',
      expect.any(Object)
    );
  });

  it('getApiKeys fetches API keys with optional provider filter', async () => {
    const data = { api_keys: [{ key: 'DEEPSEEK_API_KEY', path: '/hestia' }] };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(data));

    const result = await getApiKeys('deepseek');
    expect(result).toEqual(data.api_keys);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/api-keys?provider=deepseek',
      expect.any(Object)
    );
  });

  it('getApiKeys without provider omits query param', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ api_keys: [] }));

    await getApiKeys();
    expect(fetch).toHaveBeenCalledWith('http://test/api/v1/api-keys', expect.any(Object));
  });

  it('getLLMConfigs fetches configs list', async () => {
    const data = { items: [], total: 0 };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(data));

    const result = await getLLMConfigs();
    expect(result).toEqual(data);
  });

  it('getGlobalDefault returns null on 404', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 404 }));

    const result = await getGlobalDefault();
    expect(result).toBeNull();
  });

  it('getGlobalDefault returns config on success', async () => {
    const config = { id: '1', provider: 'deepseek', model: 'deepseek-chat' };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(config));

    const result = await getGlobalDefault();
    expect(result).toEqual(config);
  });

  it('testLLMConnection posts test request', async () => {
    const result = { success: true, latency_ms: 100, error: null };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(result));

    const response = await testLLMConnection('deepseek', 'deepseek-chat', 'DEEPSEEK_API_KEY');
    expect(response).toEqual(result);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/test',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          provider: 'deepseek',
          model: 'deepseek-chat',
          api_key_ref: 'DEEPSEEK_API_KEY',
        }),
      })
    );
  });

  it('throws on non-OK response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));

    await expect(getLLMProviders()).rejects.toThrow('Failed to fetch providers: 500');
  });
});
