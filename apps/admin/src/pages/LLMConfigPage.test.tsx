import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import LLMConfigPage from './LLMConfigPage';
import * as llmConfig from '../lib/llmConfig';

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
});
