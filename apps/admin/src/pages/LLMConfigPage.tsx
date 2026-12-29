import { useCallback, useEffect, useState } from 'react';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  ErrorNote,
  LiveRegion,
  Select,
  Skeleton,
} from '../components/ui';
import {
  createLLMConfig,
  deleteLLMConfig,
  getApiKeys,
  getGlobalDefault,
  getLLMConfigs,
  getLLMProviders,
  listAgentsLLMOverview,
  testLLMConnection,
  updateLLMConfig,
  type AgentLLMOverview,
  type ApiKey,
  type LLMConfig,
  type TestConnectionResponse,
} from '../lib/llmConfig';

const PROVIDER_LABELS: Record<string, string> = {
  deepseek: 'DeepSeek',
  alibaba: 'Alibaba',
};

export default function LLMConfigPage() {
  const [providers, setProviders] = useState<Record<string, string[]>>({});
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
  const [configs, setConfigs] = useState<LLMConfig[]>([]);
  const [globalDefault, setGlobalDefault] = useState<LLMConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Per-agent configuration state
  const [agentsOverview, setAgentsOverview] = useState<AgentLLMOverview[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(true);
  const [agentsError, setAgentsError] = useState<string | null>(null);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [editProvider, setEditProvider] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editApiKey, setEditApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  // Form state
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedApiKey, setSelectedApiKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestConnectionResponse | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const fetchAgentsOverview = useCallback(async () => {
    setAgentsLoading(true);
    setAgentsError(null);
    try {
      const response = await listAgentsLLMOverview();
      setAgentsOverview(response?.items ?? []);
    } catch (err: unknown) {
      setAgentsError(err instanceof Error ? err.message : 'Failed to load agent configurations.');
    } finally {
      setAgentsLoading(false);
    }
  }, []);

  const refreshConfigs = useCallback(async () => {
    try {
      const [configsData, defaultConfig] = await Promise.all([getLLMConfigs(), getGlobalDefault()]);
      setConfigs(configsData.items);
      setGlobalDefault(defaultConfig);
    } catch {
      // Keep the current list if refresh fails.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getLLMProviders(), getApiKeys(), getLLMConfigs(), getGlobalDefault()])
      .then(([providersData, keysData, configsData, defaultConfig]) => {
        if (cancelled) return;
        setProviders(providersData);
        setApiKeys(keysData);
        setConfigs(configsData.items);
        setGlobalDefault(defaultConfig);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load LLM configuration.');
        setLoading(false);
      });
    void fetchAgentsOverview();
    return () => {
      cancelled = true;
    };
  }, [fetchAgentsOverview]);

  const availableModels = selectedProvider ? providers[selectedProvider] || [] : [];
  const filteredApiKeys = selectedProvider
    ? apiKeys.filter((key) => !key.provider || key.provider === selectedProvider)
    : apiKeys;

  const handleProviderChange = (provider: string) => {
    setSelectedProvider(provider);
    setSelectedModel('');
    setSelectedApiKey('');
    setTestResult(null);
    setTestError(null);
  };

  const handleTestConnection = async () => {
    if (!selectedProvider || !selectedModel || !selectedApiKey) return;
    setTesting(true);
    setTestResult(null);
    setTestError(null);
    try {
      const result = await testLLMConnection(selectedProvider, selectedModel, selectedApiKey);
      setTestResult(result);
    } catch (err: unknown) {
      setTestError(err instanceof Error ? err.message : 'Test failed.');
    } finally {
      setTesting(false);
    }
  };

  const editingAgent = agentsOverview.find((agent) => agent.agent_id === editingAgentId) ?? null;
  const editAvailableModels = editProvider ? providers[editProvider] || [] : [];
  const editFilteredApiKeys = editProvider
    ? apiKeys.filter((key) => !key.provider || key.provider === editProvider)
    : apiKeys;

  const startEditAgent = (agent: AgentLLMOverview) => {
    const source = agent.agent_config ?? agent.effective_config;
    setEditingAgentId(agent.agent_id);
    setEditProvider(source?.provider ?? '');
    setEditModel(source?.model ?? '');
    setEditApiKey(source?.api_key_ref ?? '');
    setSaveError(null);
    setSavedMessage(null);
  };

  const cancelEditAgent = () => {
    setEditingAgentId(null);
    setSaveError(null);
  };

  const handleEditProviderChange = (provider: string) => {
    setEditProvider(provider);
    setEditModel('');
    setEditApiKey('');
  };

  const handleSaveAgentOverride = async () => {
    if (!editingAgent) return;
    if (!editProvider || !editModel || !editApiKey) {
      setSaveError('Provider, model, and API key are required.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      if (editingAgent.agent_config) {
        await updateLLMConfig(editingAgent.agent_config.id, {
          provider: editProvider,
          model: editModel,
          api_key_ref: editApiKey,
        });
      } else {
        await createLLMConfig({
          provider: editProvider,
          model: editModel,
          api_key_ref: editApiKey,
          agent_id: editingAgent.agent_id,
        });
      }
      setSavedMessage(`Saved LLM override for ${editingAgent.agent_name}.`);
      setEditingAgentId(null);
      await Promise.all([fetchAgentsOverview(), refreshConfigs()]);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save agent configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAgentOverride = async (agent: AgentLLMOverview) => {
    if (!agent.agent_config) return;
    setSaving(true);
    setSaveError(null);
    try {
      await deleteLLMConfig(agent.agent_config.id);
      setSavedMessage(`Removed override for ${agent.agent_name}; inheriting global default.`);
      setEditingAgentId(null);
      await Promise.all([fetchAgentsOverview(), refreshConfigs()]);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to remove agent override.');
    } finally {
      setSaving(false);
    }
  };

  const relatedLinks = [{ to: '/work', label: 'Back to Work' }];

  if (loading) {
    return (
      <AdminPageShell title="LLM Configuration" relatedLinks={relatedLinks}>
        <Skeleton rows={6} label="Loading LLM configuration" />
      </AdminPageShell>
    );
  }

  if (error) {
    return (
      <AdminPageShell title="LLM Configuration" relatedLinks={relatedLinks}>
        <ErrorNote>{error}</ErrorNote>
      </AdminPageShell>
    );
  }

  const providerOptions = [
    { value: '', label: 'Select a provider' },
    ...Object.keys(providers).map((p) => ({
      value: p,
      label: PROVIDER_LABELS[p] || p,
    })),
  ];

  const modelOptions = [
    { value: '', label: 'Select a model' },
    ...availableModels.map((m) => ({ value: m, label: m })),
  ];

  const apiKeyOptions = [
    { value: '', label: 'Select an API key' },
    ...filteredApiKeys.map((key) => ({
      value: key.key,
      label: `${key.key} (${key.path})`,
    })),
  ];

  return (
    <AdminPageShell title="LLM Configuration" relatedLinks={relatedLinks}>
      <LiveRegion
        message={`LLM configuration loaded. ${configs.length} configuration${
          configs.length === 1 ? '' : 's'
        } and ${agentsOverview.length} agent configuration${
          agentsOverview.length === 1 ? '' : 's'
        } found.`}
        politeness="polite"
        data-testid="llm-config-loaded-announcement"
      />
      <Card className="mb-6">
        <h2 className="mb-4 text-lg font-semibold">Global Default</h2>
        {globalDefault ? (
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap gap-2">
              <span className="text-muted">Provider:</span>
              <Badge tone="neutral">
                {PROVIDER_LABELS[globalDefault.provider] || globalDefault.provider}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-muted">Model:</span>
              <span>{globalDefault.model}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="text-muted">API Key:</span>
              <span className="font-mono text-xs">{globalDefault.api_key_ref}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted">No global default configured.</p>
        )}
      </Card>

      <Card className="mb-6">
        <h2 className="mb-4 text-lg font-semibold">Test Connection</h2>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Provider</label>
            <Select
              value={selectedProvider}
              onChange={handleProviderChange}
              options={providerOptions}
              aria-label="Provider"
              className="w-full"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Model</label>
            <Select
              value={selectedModel}
              onChange={setSelectedModel}
              options={modelOptions}
              aria-label="Model"
              disabled={!selectedProvider}
              className="w-full"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">API Key</label>
            <Select
              value={selectedApiKey}
              onChange={setSelectedApiKey}
              options={apiKeyOptions}
              aria-label="API Key"
              disabled={!selectedProvider}
              className="w-full"
            />
          </div>

          <Button
            variant="primary"
            onClick={() => void handleTestConnection()}
            disabled={testing || !selectedProvider || !selectedModel || !selectedApiKey}
            className="min-h-11 w-full sm:w-auto"
          >
            {testing ? 'Testing…' : 'Test Connection'}
          </Button>

          {testResult && (
            <div className="mt-4">
              {testResult.success ? (
                <div className="rounded-card border border-success bg-success/5 p-3 text-sm text-success">
                  <p className="font-semibold">Connection successful</p>
                  {testResult.latency_ms && (
                    <p className="text-xs">Latency: {testResult.latency_ms.toFixed(0)}ms</p>
                  )}
                </div>
              ) : (
                <ErrorNote>
                  <p className="font-semibold">Connection failed</p>
                  {testResult.error && <p className="text-xs">{testResult.error}</p>}
                </ErrorNote>
              )}
            </div>
          )}

          {testError && <ErrorNote>{testError}</ErrorNote>}
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold">Existing Configurations</h2>
        {configs.length === 0 ? (
          <p className="text-sm text-muted">No LLM configurations found.</p>
        ) : (
          <div className="space-y-3">
            {configs.map((config) => (
              <div
                key={config.id}
                className="rounded-lg border border-border bg-surface/40 p-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    {PROVIDER_LABELS[config.provider] || config.provider}
                  </Badge>
                  <span className="font-medium">{config.model}</span>
                  {globalDefault?.id === config.id && <Badge tone="success">Global Default</Badge>}
                </div>
                <div className="mt-2 text-xs text-muted">
                  <span className="font-mono">{config.api_key_ref}</span>
                  {config.agent_id && <span className="ml-2">Agent: {config.agent_id}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Agent Configurations</h2>
          <span className="text-xs text-muted">
            Overrides and inheritance from the global default
          </span>
        </div>
        {savedMessage && (
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="mt-2 break-words text-sm text-success"
          >
            {savedMessage}
          </p>
        )}
        {agentsLoading ? (
          <div className="mt-4">
            <Skeleton rows={3} label="Loading agent configurations" />
          </div>
        ) : agentsError ? (
          <div className="mt-4">
            <ErrorNote onRetry={() => void fetchAgentsOverview()}>{agentsError}</ErrorNote>
          </div>
        ) : agentsOverview.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No agents found.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {agentsOverview.map((agent) => {
              const isEditing = editingAgentId === agent.agent_id;
              return (
                <div
                  key={agent.agent_id}
                  className="rounded-lg border border-border bg-surface/40 p-3 text-sm"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words font-medium">{agent.agent_name}</span>
                        <span className="text-xs text-muted">({agent.agent_id})</span>
                        {agent.has_override ? (
                          <Badge tone="primary">Override</Badge>
                        ) : agent.inherited ? (
                          <Badge tone="neutral">Inherited</Badge>
                        ) : (
                          <Badge tone="neutral">Not configured</Badge>
                        )}
                      </div>
                      <div className="mt-2 break-words text-xs text-muted">
                        {agent.effective_config ? (
                          <>
                            <span>
                              {PROVIDER_LABELS[agent.effective_config.provider] ||
                                agent.effective_config.provider}
                            </span>{' '}
                            / <span>{agent.effective_config.model}</span> /{' '}
                            <span className="font-mono">{agent.effective_config.api_key_ref}</span>
                            {agent.inherited && (
                              <span className="ml-2">Inherited from global default</span>
                            )}
                            {agent.has_override && (
                              <span className="ml-2">Agent-specific override</span>
                            )}
                          </>
                        ) : (
                          <span>No configuration (no global default)</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-h-11 w-full sm:w-auto"
                        aria-label={`Configure ${agent.agent_name}`}
                        onClick={() => startEditAgent(agent)}
                        disabled={saving && isEditing}
                      >
                        {agent.has_override ? 'Edit override' : 'Configure'}
                      </Button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-4 border-t border-border pt-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Select
                          label="Override provider"
                          value={editProvider}
                          onChange={handleEditProviderChange}
                          options={[
                            { value: '', label: 'Select a provider' },
                            ...Object.keys(providers).map((provider) => ({
                              value: provider,
                              label: PROVIDER_LABELS[provider] || provider,
                            })),
                          ]}
                          disabled={saving}
                          className="w-full"
                        />
                        <Select
                          label="Override model"
                          value={editModel}
                          onChange={setEditModel}
                          options={[
                            { value: '', label: 'Select a model' },
                            ...editAvailableModels.map((model) => ({
                              value: model,
                              label: model,
                            })),
                          ]}
                          disabled={saving || !editProvider}
                          className="w-full"
                        />
                        <Select
                          label="Override API key"
                          value={editApiKey}
                          onChange={setEditApiKey}
                          options={[
                            { value: '', label: 'Select an API key' },
                            ...editFilteredApiKeys.map((key) => ({
                              value: key.key,
                              label: `${key.key} (${key.path})`,
                            })),
                          ]}
                          disabled={saving || !editProvider}
                          className="w-full"
                        />
                      </div>
                      {saveError && (
                        <div className="mt-3">
                          <ErrorNote>{saveError}</ErrorNote>
                        </div>
                      )}
                      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                        {agent.agent_config && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11 w-full sm:w-auto"
                            onClick={() => void handleRemoveAgentOverride(agent)}
                            disabled={saving}
                          >
                            Remove override
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-11 w-full sm:w-auto"
                          onClick={cancelEditAgent}
                          disabled={saving}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          className="min-h-11 w-full sm:w-auto"
                          onClick={() => void handleSaveAgentOverride()}
                          disabled={saving || !editProvider || !editModel || !editApiKey}
                        >
                          {saving ? 'Saving…' : 'Save override'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </AdminPageShell>
  );
}
