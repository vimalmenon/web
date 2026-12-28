import { useEffect, useState } from 'react';
import { AdminPageShell, Badge, Button, Card, ErrorNote, Select, Skeleton } from '../components/ui';
import {
  getApiKeys,
  getGlobalDefault,
  getLLMConfigs,
  getLLMProviders,
  testLLMConnection,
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

  // Form state
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedApiKey, setSelectedApiKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<TestConnectionResponse | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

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
    return () => {
      cancelled = true;
    };
  }, []);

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
    </AdminPageShell>
  );
}
