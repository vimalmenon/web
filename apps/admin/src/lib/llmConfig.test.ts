import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createLLMConfig,
  deleteLLMConfig,
  getApiKeys,
  getGlobalDefault,
  getLLMConfigs,
  getLLMProviders,
  listAgentsLLMOverview,
  setGlobalDefault,
  testLLMConnection,
  updateLLMConfig,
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

describe('COM-24 per-agent LLM config client', () => {
  it('listAgentsLLMOverview fetches the agents overview', async () => {
    const data = {
      items: [
        {
          agent_id: 'code-analyst',
          agent_name: 'Code Analyst',
          has_override: false,
          agent_config: null,
          effective_config: {
            id: '1',
            provider: 'deepseek',
            model: 'deepseek-chat',
            api_key_ref: 'DEEPSEEK_API_KEY',
            agent_id: null,
            created_at: '',
            updated_at: '',
          },
          inherited: true,
        },
      ],
      total: 1,
    };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(data));

    const result = await listAgentsLLMOverview();
    expect(result).toEqual(data);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/agents/overview',
      expect.any(Object)
    );
  });

  it('listAgentsLLMOverview throws on non-OK response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(listAgentsLLMOverview()).rejects.toThrow('Failed to fetch agents overview: 500');
  });

  it('createLLMConfig posts an agent config', async () => {
    const config = {
      id: '2',
      provider: 'alibaba',
      model: 'qwen-plus',
      api_key_ref: 'ALIBABA_API_KEY',
      agent_id: 'code-analyst',
      created_at: '',
      updated_at: '',
    };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(config));

    const result = await createLLMConfig({
      provider: 'alibaba',
      model: 'qwen-plus',
      api_key_ref: 'ALIBABA_API_KEY',
      agent_id: 'code-analyst',
    });
    expect(result).toEqual(config);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          provider: 'alibaba',
          model: 'qwen-plus',
          api_key_ref: 'ALIBABA_API_KEY',
          agent_id: 'code-analyst',
        }),
      })
    );
  });

  it('updateLLMConfig PATCHes the config and throws on error', async () => {
    const config = {
      id: '2',
      provider: 'deepseek',
      model: 'deepseek-reasoner',
      api_key_ref: 'DEEPSEEK_API_KEY',
      agent_id: 'code-analyst',
      created_at: '',
      updated_at: '',
    };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(config));

    await updateLLMConfig('2', {
      provider: 'deepseek',
      model: 'deepseek-reasoner',
      api_key_ref: 'DEEPSEEK_API_KEY',
    });
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/2',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          provider: 'deepseek',
          model: 'deepseek-reasoner',
          api_key_ref: 'DEEPSEEK_API_KEY',
        }),
      })
    );

    vi.mocked(fetch).mockResolvedValueOnce(new Response('bad model', { status: 422 }));
    await expect(updateLLMConfig('2', { model: 'bad' })).rejects.toThrow(
      'Failed to update LLM config: 422 bad model'
    );
  });

  it('deleteLLMConfig DELETEs the config and throws on error', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
    await deleteLLMConfig('2');
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/2',
      expect.objectContaining({ method: 'DELETE' })
    );

    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(deleteLLMConfig('2')).rejects.toThrow('Failed to delete LLM config: 500');
  });
});

describe('llmConfig client error and global-default paths', () => {
  it('getGlobalDefault throws on non-404 errors', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(getGlobalDefault()).rejects.toThrow('Failed to fetch global default: 500');
  });

  it('createLLMConfig throws on failure', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('bad', { status: 422 }));
    await expect(
      createLLMConfig({ provider: 'deepseek', model: 'deepseek-chat', api_key_ref: 'KEY' })
    ).rejects.toThrow('Failed to create LLM config: 422 bad');
  });

  it('setGlobalDefault PUTs the config id and throws on failure', async () => {
    const config = { id: '1', provider: 'deepseek', model: 'deepseek-chat' };
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(config));
    const result = await setGlobalDefault('1');
    expect(result).toEqual(config);
    expect(fetch).toHaveBeenCalledWith(
      'http://test/api/v1/llm-configs/global/default',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ config_id: '1' }) })
    );

    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(setGlobalDefault('1')).rejects.toThrow('Failed to set global default: 500');
  });

  it('getLLMConfigs throws on non-OK response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(getLLMConfigs()).rejects.toThrow('Failed to fetch LLM configs: 500');
  });

  it('getApiKeys throws on non-OK response', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(getApiKeys()).rejects.toThrow('Failed to fetch API keys: 500');
  });
});
