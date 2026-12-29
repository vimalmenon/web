import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LLMConfigPage from './LLMConfigPage';
import * as llmConfig from '../lib/llmConfig';
import { chooseSelectOption } from '../test/select';

vi.mock('../lib/llmConfig');

beforeEach(() => {
  vi.mocked(llmConfig.getLLMProviders).mockResolvedValue({
    deepseek: ['deepseek-chat', 'deepseek-coder'],
    alibaba: ['qwen-plus', 'qwen-max'],
  });
  vi.mocked(llmConfig.getApiKeys).mockResolvedValue([
    {
      key: 'DEEPSEEK_API_KEY',
      path: '/hestia',
      provider: 'deepseek',
      version: 1,
      updated_at: '2026-12-28T00:00:00Z',
      comment: '',
      masked_value: '••••••••',
      value_length: 32,
      used_by: [],
    },
    {
      key: 'ALIBABA_API_KEY',
      path: '/hestia',
      provider: 'alibaba',
      version: 1,
      updated_at: '2026-12-28T00:00:00Z',
      comment: '',
      masked_value: '••••••••',
      value_length: 32,
      used_by: [],
    },
  ]);
  vi.mocked(llmConfig.getLLMConfigs).mockResolvedValue({ items: [], total: 0 });
  vi.mocked(llmConfig.getGlobalDefault).mockResolvedValue(null);
  vi.mocked(llmConfig.listAgentsLLMOverview).mockResolvedValue({ items: [], total: 0 });
});

afterEach(cleanup);

function renderPage() {
  return render(
    <MemoryRouter>
      <LLMConfigPage />
    </MemoryRouter>
  );
}

describe('LLMConfigPage', () => {
  it('shows loading skeleton initially', () => {
    vi.mocked(llmConfig.getLLMProviders).mockReturnValue(new Promise(() => undefined));
    renderPage();
    expect(screen.getByText('Loading LLM configuration')).toBeInTheDocument();
  });

  it('renders global default section', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Global Default')).toBeInTheDocument();
    });
    expect(screen.getByText('No global default configured.')).toBeInTheDocument();
  });

  it('shows existing global default when present', async () => {
    vi.mocked(llmConfig.getGlobalDefault).mockResolvedValue({
      id: '1',
      provider: 'deepseek',
      model: 'deepseek-chat',
      api_key_ref: 'DEEPSEEK_API_KEY',
      agent_id: null,
      created_at: '2026-12-28T00:00:00Z',
      updated_at: '2026-12-28T00:00:00Z',
    });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('DeepSeek')).toBeInTheDocument();
    });
    expect(screen.getByText('deepseek-chat')).toBeInTheDocument();
    expect(screen.getByText('DEEPSEEK_API_KEY')).toBeInTheDocument();
  });

  it('renders provider dropdown with options', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });
    const providerSelect = screen.getByLabelText('Provider');
    expect(providerSelect).toBeInTheDocument();
  });

  it('populates model dropdown based on selected provider', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });

    // Select DeepSeek provider
    const providerSelect = screen.getByLabelText('Provider');
    fireEvent.click(providerSelect);
    const deepseekOption = await screen.findByText('DeepSeek');
    fireEvent.click(deepseekOption);

    // Model dropdown should now have DeepSeek models
    await waitFor(() => {
      expect(screen.getByLabelText('Model')).toBeInTheDocument();
    });
    const modelSelect = screen.getByLabelText('Model');
    fireEvent.click(modelSelect);
    expect(await screen.findByText('deepseek-chat')).toBeInTheDocument();
    expect(screen.getByText('deepseek-coder')).toBeInTheDocument();
  });

  it('filters API keys by selected provider', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });

    // Select DeepSeek provider
    const providerSelect = screen.getByLabelText('Provider');
    fireEvent.click(providerSelect);
    const deepseekOption = await screen.findByText('DeepSeek');
    fireEvent.click(deepseekOption);

    // API key dropdown should only show DeepSeek keys
    await waitFor(() => {
      expect(screen.getByLabelText('API Key')).toBeInTheDocument();
    });
    const apiKeySelect = screen.getByLabelText('API Key');
    fireEvent.click(apiKeySelect);
    expect(await screen.findByText(/DEEPSEEK_API_KEY/)).toBeInTheDocument();
    expect(screen.queryByText(/ALIBABA_API_KEY/)).not.toBeInTheDocument();
  });

  it('disables Test Connection button when fields are incomplete', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /test connection/i })).toBeInTheDocument();
    });

    const testButton = screen.getByRole('button', { name: /test connection/i });
    expect(testButton).toBeDisabled();
  });

  it('enables Test Connection button when all fields are selected', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });

    // Select provider
    fireEvent.click(screen.getByLabelText('Provider'));
    fireEvent.click(await screen.findByText('DeepSeek'));

    // Select model
    fireEvent.click(screen.getByLabelText('Model'));
    fireEvent.click(await screen.findByText('deepseek-chat'));

    // Select API key
    fireEvent.click(screen.getByLabelText('API Key'));
    fireEvent.click(await screen.findByText(/DEEPSEEK_API_KEY/));

    // Test button should be enabled
    await waitFor(() => {
      const testButton = screen.getByRole('button', { name: /test connection/i });
      expect(testButton).not.toBeDisabled();
    });
  });

  it('calls testLLMConnection and shows success result', async () => {
    vi.mocked(llmConfig.testLLMConnection).mockResolvedValue({
      success: true,
      latency_ms: 150,
      error: null,
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });

    // Fill all fields
    fireEvent.click(screen.getByLabelText('Provider'));
    fireEvent.click(await screen.findByText('DeepSeek'));
    fireEvent.click(screen.getByLabelText('Model'));
    fireEvent.click(await screen.findByText('deepseek-chat'));
    fireEvent.click(screen.getByLabelText('API Key'));
    fireEvent.click(await screen.findByText(/DEEPSEEK_API_KEY/));

    // Click test
    fireEvent.click(screen.getByRole('button', { name: /test connection/i }));

    await waitFor(() => {
      expect(llmConfig.testLLMConnection).toHaveBeenCalledWith(
        'deepseek',
        'deepseek-chat',
        'DEEPSEEK_API_KEY'
      );
    });

    expect(await screen.findByText('Connection successful')).toBeInTheDocument();
    expect(screen.getByText(/Latency: 150ms/)).toBeInTheDocument();
  });

  it('shows error when test connection fails', async () => {
    vi.mocked(llmConfig.testLLMConnection).mockResolvedValue({
      success: false,
      latency_ms: null,
      error: 'Invalid API key',
    });

    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText('Provider')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText('Provider'));
    fireEvent.click(await screen.findByText('DeepSeek'));
    fireEvent.click(screen.getByLabelText('Model'));
    fireEvent.click(await screen.findByText('deepseek-chat'));
    fireEvent.click(screen.getByLabelText('API Key'));
    fireEvent.click(await screen.findByText(/DEEPSEEK_API_KEY/));

    fireEvent.click(screen.getByRole('button', { name: /test connection/i }));

    expect(await screen.findByText('Connection failed')).toBeInTheDocument();
    expect(screen.getByText('Invalid API key')).toBeInTheDocument();
  });

  it('shows error note when API fails', async () => {
    vi.mocked(llmConfig.getLLMProviders).mockRejectedValue(new Error('Network error'));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
  });

  it('shows existing configurations list', async () => {
    vi.mocked(llmConfig.getLLMConfigs).mockResolvedValue({
      items: [
        {
          id: '1',
          provider: 'deepseek',
          model: 'deepseek-chat',
          api_key_ref: 'DEEPSEEK_API_KEY',
          agent_id: null,
          created_at: '2026-12-28T00:00:00Z',
          updated_at: '2026-12-28T00:00:00Z',
        },
      ],
      total: 1,
    });
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Existing Configurations')).toBeInTheDocument();
    });
    expect(screen.getByText('DeepSeek')).toBeInTheDocument();
    expect(screen.getByText('deepseek-chat')).toBeInTheDocument();
  });

  it('is mobile responsive with proper touch targets', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /test connection/i })).toBeInTheDocument();
    });
    const testButton = screen.getByRole('button', { name: /test connection/i });
    expect(testButton).toHaveClass('min-h-11');
    expect(testButton).toHaveClass('w-full');
    expect(testButton).toHaveClass('sm:w-auto');
  });

  const globalConfig = {
    id: 'global-1',
    provider: 'deepseek',
    model: 'deepseek-chat',
    api_key_ref: 'DEEPSEEK_API_KEY',
    agent_id: null,
    created_at: '2026-12-28T00:00:00Z',
    updated_at: '2026-12-28T00:00:00Z',
  };

  const inheritedAgent = {
    agent_id: 'code-analyst',
    agent_name: 'Code Analyst',
    has_override: false,
    agent_config: null,
    effective_config: globalConfig,
    inherited: true,
  };

  const overrideAgent = {
    agent_id: 'product-owner',
    agent_name: 'Product Owner',
    has_override: true,
    agent_config: {
      id: 'agent-cfg-1',
      provider: 'alibaba',
      model: 'qwen-plus',
      api_key_ref: 'ALIBABA_API_KEY',
      agent_id: 'product-owner',
      created_at: '2026-12-28T00:00:00Z',
      updated_at: '2026-12-28T00:00:00Z',
    },
    effective_config: {
      id: 'agent-cfg-1',
      provider: 'alibaba',
      model: 'qwen-plus',
      api_key_ref: 'ALIBABA_API_KEY',
      agent_id: 'product-owner',
      created_at: '2026-12-28T00:00:00Z',
      updated_at: '2026-12-28T00:00:00Z',
    },
    inherited: false,
  };

  function mockAgents() {
    vi.mocked(llmConfig.listAgentsLLMOverview).mockResolvedValue({
      items: [inheritedAgent, overrideAgent],
      total: 2,
    });
  }

  it('lists all agents with effective configs, override and inheritance status', async () => {
    mockAgents();
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('Agent Configurations')).toBeInTheDocument();
      expect(screen.getByText('Code Analyst')).toBeInTheDocument();
    });
    expect(screen.getByText('Product Owner')).toBeInTheDocument();
    expect(screen.getByText('Inherited from global default')).toBeInTheDocument();
    expect(screen.getByText('Agent-specific override')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Configure Code Analyst' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Configure Product Owner' })).toBeInTheDocument();
  });

  it('creates an agent override from the inherited global default values', async () => {
    mockAgents();
    vi.mocked(llmConfig.createLLMConfig).mockResolvedValue(overrideAgent.agent_config);
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Configure Code Analyst' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Configure Code Analyst' }));
    expect(screen.getByRole('button', { name: 'Save override' })).toBeInTheDocument();
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Override provider' }),
      'Alibaba'
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Override model' }), 'qwen-plus');
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Override API key' }),
      /ALIBABA_API_KEY/
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save override' }));

    await waitFor(() =>
      expect(llmConfig.createLLMConfig).toHaveBeenCalledWith({
        provider: 'alibaba',
        model: 'qwen-plus',
        api_key_ref: 'ALIBABA_API_KEY',
        agent_id: 'code-analyst',
      })
    );
    expect(llmConfig.updateLLMConfig).not.toHaveBeenCalled();
    expect(await screen.findByText('Saved LLM override for Code Analyst.')).toBeInTheDocument();
    expect(llmConfig.listAgentsLLMOverview).toHaveBeenCalledTimes(2);
  });

  it('edits an existing agent override with updateLLMConfig', async () => {
    mockAgents();
    vi.mocked(llmConfig.updateLLMConfig).mockResolvedValue({
      ...overrideAgent.agent_config,
      model: 'qwen-max',
    });
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Configure Product Owner' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Configure Product Owner' }));
    expect(screen.getByRole('combobox', { name: 'Override provider' })).toHaveTextContent(
      'Alibaba'
    );
    expect(screen.getByRole('combobox', { name: 'Override model' })).toHaveTextContent('qwen-plus');
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Override model' }), 'qwen-max');
    fireEvent.click(screen.getByRole('button', { name: 'Save override' }));

    await waitFor(() =>
      expect(llmConfig.updateLLMConfig).toHaveBeenCalledWith('agent-cfg-1', {
        provider: 'alibaba',
        model: 'qwen-max',
        api_key_ref: 'ALIBABA_API_KEY',
      })
    );
    expect(llmConfig.createLLMConfig).not.toHaveBeenCalled();
  });

  it('removes an agent override and returns to inherited config', async () => {
    mockAgents();
    vi.mocked(llmConfig.deleteLLMConfig).mockResolvedValue(undefined);
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Configure Product Owner' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Configure Product Owner' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove override' }));

    await waitFor(() => expect(llmConfig.deleteLLMConfig).toHaveBeenCalledWith('agent-cfg-1'));
    expect(
      await screen.findByText('Removed override for Product Owner; inheriting global default.')
    ).toBeInTheDocument();
  });

  it('cancels editing an agent override without saving', async () => {
    mockAgents();
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Configure Code Analyst' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Configure Code Analyst' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Save override' })).not.toBeInTheDocument();
    expect(llmConfig.createLLMConfig).not.toHaveBeenCalled();
    expect(llmConfig.updateLLMConfig).not.toHaveBeenCalled();
  });

  it('shows an error when saving an agent override fails', async () => {
    mockAgents();
    vi.mocked(llmConfig.createLLMConfig).mockRejectedValue(new Error('Save failed'));
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Configure Code Analyst' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Configure Code Analyst' }));
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Override provider' }),
      'Alibaba'
    );
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Override model' }), 'qwen-plus');
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Override API key' }),
      /ALIBABA_API_KEY/
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save override' }));
    expect(await screen.findByText('Save failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save override' })).toBeEnabled();
  });

  it('announces loaded configuration and agent counts politely', async () => {
    renderPage();

    const announcement = await screen.findByTestId('llm-config-loaded-announcement');
    expect(announcement).toHaveAttribute('aria-live', 'polite');
    expect(announcement).toHaveAttribute('aria-atomic', 'true');
    expect(announcement).toHaveTextContent(
      'LLM configuration loaded. 0 configurations and 0 agent configurations found.'
    );
  });
});
