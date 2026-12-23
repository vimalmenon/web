import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chooseSelectOption } from '../test/select';
import OracleParametersSection from './OracleParametersSection';
import {
  getOracleParameterVersions,
  getOracleParameters,
  rollbackParameter,
  updateOracleParameter,
} from '../lib/oracle';

vi.mock('../lib/oracle', () => ({
  getOracleParameters: vi.fn(),
  updateOracleParameter: vi.fn(),
  getOracleParameterVersions: vi.fn(),
  rollbackParameter: vi.fn(),
  RISK_APPETITE_VALUES: ['conservative', 'balanced', 'aggressive'],
}));

const tunable = {
  key: 'risk_appetite',
  label: 'Risk appetite',
  value: 'balanced',
  description: '',
  kind: 'tunable',
  read_only: false,
  updated_at: 't',
  updated_by: 'admin',
};

const scopeParam = {
  key: 'scope_text',
  label: 'Scope text',
  value: 'the scope',
  description: '',
  kind: 'scope',
  read_only: true,
  updated_at: 't',
  updated_by: 'admin',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getOracleParameters).mockResolvedValue([scopeParam, tunable]);
  vi.mocked(updateOracleParameter).mockResolvedValue({ ...tunable, value: 'aggressive' });
  vi.mocked(rollbackParameter).mockResolvedValue({ ...tunable, value: 'balanced' });
  vi.mocked(getOracleParameterVersions).mockResolvedValue([
    {
      version: 1,
      label: '',
      value: 'balanced',
      description: '',
      kind: 'tunable',
      updated_at: 't0',
      updated_by: 'seed',
      is_current: false,
    },
    {
      version: 2,
      label: '',
      value: 'balanced',
      description: '',
      kind: 'tunable',
      updated_at: 't',
      updated_by: 'admin',
      is_current: true,
    },
  ]);
});

afterEach(cleanup);

describe('OracleParametersSection', () => {
  it('loads and shows parameters', async () => {
    render(<OracleParametersSection />);

    await waitFor(() => expect(getOracleParameters).toHaveBeenCalled());
    expect(screen.getByText('Risk appetite')).toBeTruthy();
    expect(screen.getByText('balanced')).toBeTruthy();
    expect(screen.getByText('Managed in Scope editor')).toBeTruthy();
  });

  it('edits and saves a tunable parameter', async () => {
    render(<OracleParametersSection />);

    await waitFor(() => expect(getOracleParameters).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: /Edit risk_appetite/ }));
    await chooseSelectOption(
      screen.getByRole('combobox', { name: 'Edit risk_appetite' }),
      'aggressive'
    );
    fireEvent.click(screen.getByRole('button', { name: /^Save$/ }));

    await waitFor(() =>
      expect(updateOracleParameter).toHaveBeenCalledWith('risk_appetite', 'aggressive')
    );
  });

  it('loads parameter history', async () => {
    render(<OracleParametersSection />);

    await waitFor(() => expect(getOracleParameters).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'History for risk_appetite' }));

    await waitFor(() => expect(getOracleParameterVersions).toHaveBeenCalledWith('risk_appetite'));
    expect(screen.getByText(/\(current\)/)).toBeTruthy();
    expect(screen.getAllByText('balanced').length).toBeGreaterThanOrEqual(2);
  });

  it('rolls back a parameter to a prior version', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<OracleParametersSection />);

    await waitFor(() => expect(getOracleParameters).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'History for risk_appetite' }));
    await waitFor(() => expect(getOracleParameterVersions).toHaveBeenCalledWith('risk_appetite'));

    fireEvent.click(screen.getByRole('button', { name: 'Rollback risk_appetite to v1' }));

    await waitFor(() => expect(rollbackParameter).toHaveBeenCalledWith('risk_appetite', 1));
    expect(confirmSpy).toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('shows an error when loading fails', async () => {
    vi.mocked(getOracleParameters).mockRejectedValue(new Error('boom'));
    render(<OracleParametersSection />);

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
  });

  it('shows an empty state when there are no parameters', async () => {
    vi.mocked(getOracleParameters).mockResolvedValue([]);
    render(<OracleParametersSection />);

    await waitFor(() => expect(screen.getByText(/No parameters to show/)).toBeTruthy());
  });
});
