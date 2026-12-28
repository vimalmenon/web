/** LLM configuration API client. */

import { API_BASE, apiHeaders } from './helios';

export interface LLMProvider {
  name: string;
  models: string[];
}

export interface ApiKey {
  key: string;
  path: string;
  provider: string | null;
  version: number;
  updated_at: string;
  comment: string;
  masked_value: string;
  value_length: number;
  used_by: Array<{ namespace: string; secret: string }>;
}

export interface LLMConfig {
  id: string;
  provider: string;
  model: string;
  api_key_ref: string;
  agent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LLMConfigCreate {
  provider: string;
  model: string;
  api_key_ref: string;
  agent_id?: string | null;
}

export interface LLMConfigUpdate {
  provider?: string;
  model?: string;
  api_key_ref?: string;
}

export interface AgentLLMOverview {
  agent_id: string;
  agent_name: string;
  has_override: boolean;
  agent_config: LLMConfig | null;
  effective_config: LLMConfig | null;
  inherited: boolean;
}

export interface AgentLLMOverviewResponse {
  items: AgentLLMOverview[];
  total: number;
}

export interface LLMConfigListResponse {
  items: LLMConfig[];
  total: number;
}

export interface TestConnectionResponse {
  success: boolean;
  latency_ms: number | null;
  error: string | null;
}

export async function getLLMProviders(): Promise<Record<string, string[]>> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/providers`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch providers: ${resp.status}`);
  }
  return (await resp.json()) as Record<string, string[]>;
}

export async function getApiKeys(provider?: string): Promise<ApiKey[]> {
  const params = provider ? `?provider=${encodeURIComponent(provider)}` : '';
  const resp = await fetch(`${API_BASE}/api/v1/api-keys${params}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch API keys: ${resp.status}`);
  }
  const data = (await resp.json()) as { api_keys: ApiKey[] };
  return data.api_keys;
}

export async function getLLMConfigs(): Promise<LLMConfigListResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch LLM configs: ${resp.status}`);
  }
  return (await resp.json()) as LLMConfigListResponse;
}

export async function getGlobalDefault(): Promise<LLMConfig | null> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/global/default`, {
    headers: await apiHeaders(),
  });
  if (resp.status === 404) {
    return null;
  }
  if (!resp.ok) {
    throw new Error(`Failed to fetch global default: ${resp.status}`);
  }
  return (await resp.json()) as LLMConfig;
}

export async function createLLMConfig(data: LLMConfigCreate): Promise<LLMConfig> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(data),
  });
  if (!resp.ok) {
    const error = await resp.text();
    throw new Error(`Failed to create LLM config: ${resp.status} ${error}`);
  }
  return (await resp.json()) as LLMConfig;
}

export async function setGlobalDefault(configId: string): Promise<LLMConfig> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/global/default`, {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify({ config_id: configId }),
  });
  if (!resp.ok) {
    throw new Error(`Failed to set global default: ${resp.status}`);
  }
  return (await resp.json()) as LLMConfig;
}

export async function testLLMConnection(
  provider: string,
  model: string,
  apiKeyRef: string
): Promise<TestConnectionResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/test`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ provider, model, api_key_ref: apiKeyRef }),
  });
  if (!resp.ok) {
    const error = await resp.text();
    throw new Error(`Failed to test connection: ${resp.status} ${error}`);
  }
  return (await resp.json()) as TestConnectionResponse;
}

export async function listAgentsLLMOverview(): Promise<AgentLLMOverviewResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/agents/overview`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to fetch agents overview: ${resp.status}`);
  }
  return (await resp.json()) as AgentLLMOverviewResponse;
}

export async function updateLLMConfig(id: string, data: LLMConfigUpdate): Promise<LLMConfig> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(data),
  });
  if (!resp.ok) {
    const detail = await resp.text();
    throw new Error(`Failed to update LLM config: ${resp.status}${detail ? ` ${detail}` : ''}`);
  }
  return (await resp.json()) as LLMConfig;
}

export async function deleteLLMConfig(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/llm-configs/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(`Failed to delete LLM config: ${resp.status}`);
  }
}
