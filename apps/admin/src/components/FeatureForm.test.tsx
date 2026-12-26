// @ts-expect-error The admin app does not include Node typings; this is a test-only import.
import { readFileSync } from 'node:fs';
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FeatureForm from './FeatureForm';
import { createFeature, type FeatureCatalogEntry } from '../lib/features';

vi.mock('../lib/features', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/features')>();
  return { ...actual, createFeature: vi.fn() };
});

const savedFeature: FeatureCatalogEntry = {
  key: 'billing',
  name: 'Billing',
  description: 'Billing workflows',
  status: 'live',
  owning_agent: 'Product Owner',
  canonical_feature_key: null,
  aliases: [],
  docs_slug: null,
  docs_title: null,
  routes: [],
  api_endpoints: [],
  done: 0,
  total: 0,
  last_updated: null,
  source: 'manual',
  scope: null,
};

beforeEach(() => {
  vi.mocked(createFeature).mockReset().mockResolvedValue(savedFeature);
});

afterEach(cleanup);

describe('FeatureForm optional scope', () => {
  it('renders the optional scope field with an accessible label and no raw input', () => {
    render(<FeatureForm />);

    const scopeInput = screen.getByLabelText('Scope');
    expect(scopeInput.getAttribute('type')).toBe('text');
    expect(scopeInput.classList.contains('min-h-11')).toBe(true);
    expect(scopeInput.classList.contains('w-full')).toBe(true);
    expect(screen.getByText('(optional)')).toBeTruthy();
    expect(screen.getByText('Scope')).toBeTruthy();

    const source = readFileSync('src/components/FeatureForm.tsx', 'utf8');
    expect(source).toMatch(/import\s*\{[^}]*ScopeField[^}]*\}\s*from '\.\/ui'/s);
    expect(source).toContain('<ScopeField');
    expect(source).toMatch(/\blabel="Scope"/);
    expect(source).toMatch(/\boptional\b/);
    expect(source).not.toMatch(/<input[\s>/]/);
    expect(source).not.toMatch(/<select[\s>/]/);
    expect(source).not.toMatch(/<textarea[\s>/]/);
  });

  it('submits successfully with empty scope and calls the API without scope', async () => {
    const onSaved = vi.fn();
    render(<FeatureForm onSaved={onSaved} />);

    await userEvent.type(screen.getByLabelText('Feature key'), 'billing');
    await userEvent.type(screen.getByLabelText('Feature name'), 'Billing');
    expect((screen.getByLabelText('Scope') as HTMLInputElement).value).toBe('');
    await userEvent.click(screen.getByRole('button', { name: 'Create feature' }));

    await waitFor(() => expect(createFeature).toHaveBeenCalledTimes(1));
    expect(createFeature).toHaveBeenCalledWith({
      key: 'billing',
      name: 'Billing',
      description: '',
      owning_agent: '',
      status: 'live',
    });
    expect(vi.mocked(createFeature).mock.calls[0][0]).not.toHaveProperty('scope');
    expect(await screen.findByRole('status')).toHaveTextContent('Saved feature Billing.');
    expect(onSaved).toHaveBeenCalledWith(savedFeature);
  });

  it('submits with a trimmed scope when provided', async () => {
    render(
      <FeatureForm
        initial={{
          key: 'seo',
          name: 'SEO',
          description: 'Search work',
          owning_agent: 'SEO Agent',
          status: 'beta',
        }}
      />
    );

    await userEvent.type(screen.getByLabelText('Scope'), '  Oracle  ');
    await userEvent.click(screen.getByRole('button', { name: 'Create feature' }));

    await waitFor(() => expect(createFeature).toHaveBeenCalledTimes(1));
    expect(createFeature).toHaveBeenCalledWith({
      key: 'seo',
      name: 'SEO',
      description: 'Search work',
      owning_agent: 'SEO Agent',
      status: 'beta',
      scope: 'Oracle',
    });
  });

  it('requires a feature key and reports API failures', async () => {
    render(<FeatureForm />);

    await userEvent.click(screen.getByRole('button', { name: 'Create feature' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Feature key is required.');
    expect(createFeature).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Feature key'), 'billing');
    vi.mocked(createFeature).mockRejectedValueOnce(new Error('Feature create failed: 502'));
    await userEvent.click(screen.getByRole('button', { name: 'Create feature' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Feature create failed: 502');
  });

  it('uses the key as the fallback name when name is blank', async () => {
    render(<FeatureForm />);
    await userEvent.type(screen.getByLabelText('Feature key'), 'billing');
    await userEvent.click(screen.getByRole('button', { name: 'Create feature' }));
    await waitFor(() => expect(createFeature).toHaveBeenCalledTimes(1));
    expect(createFeature).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'billing', name: 'billing' })
    );
  });
});
