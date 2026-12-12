import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ServiceAdvisorPanel from './ServiceAdvisorPanel';
import {
  acceptDecompositionCandidate,
  acceptServiceProposal,
  dismissServiceProposal,
  generateDecomposition,
  listDecompositionReports,
  listServiceProposals,
  proposeServiceChanges,
} from '../lib/helios';

vi.mock('../lib/helios', () => ({
  proposeServiceChanges: vi.fn(),
  listServiceProposals: vi.fn(),
  acceptServiceProposal: vi.fn(),
  dismissServiceProposal: vi.fn(),
  generateDecomposition: vi.fn(),
  listDecompositionReports: vi.fn(),
  acceptDecompositionCandidate: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listServiceProposals).mockResolvedValue([]);
  vi.mocked(listDecompositionReports).mockResolvedValue([]);
});

afterEach(cleanup);

describe('ServiceAdvisorPanel', () => {
  it('renders both cards', async () => {
    render(<ServiceAdvisorPanel />);

    expect(await screen.findByText('Service change proposals')).toBeTruthy();
    expect(screen.getByText('Microservice decomposition')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Propose changes/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Analyse/ })).toBeTruthy();
  });

  it('shows empty state when no proposals', async () => {
    render(<ServiceAdvisorPanel />);

    await waitFor(() => {
      expect(screen.getByText(/No service proposals yet/)).toBeTruthy();
    });
  });

  it('generates proposals', async () => {
    const proposal = {
      id: 'sp-1',
      title: 'Add HPA',
      target_service: 'hestia',
      kind: 'k8s',
      files: ['homelab-army/services/hestia/x.yaml'],
      change_summary: 'add hpa',
      diff_sketch: '',
      rationale: 'scale',
      risk: 'low',
      effort: 'S',
      test_plan: 'none',
      status: 'pending',
      created_at: '',
      created_identifier: null,
    };

    vi.mocked(listServiceProposals).mockResolvedValueOnce([]).mockResolvedValue([proposal]);
    vi.mocked(proposeServiceChanges).mockResolvedValue([proposal]);

    render(<ServiceAdvisorPanel />);
    fireEvent.change(screen.getByLabelText('Service'), {
      target: { value: 'hestia' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Propose changes/ }));

    await waitFor(() => {
      expect(screen.getByText('Add HPA')).toBeTruthy();
    });
    expect(vi.mocked(proposeServiceChanges).mock.calls[0][0]).toBe('hestia');
  });

  it('runs decomposition analysis', async () => {
    vi.mocked(generateDecomposition).mockResolvedValue({
      id: 'dc-1',
      summary: 'split payments out',
      candidates: [
        {
          name: 'payments',
          split_from: 'hestia',
          why: 'bounded context',
          principle: 'SRP',
          effort: 'L',
          migration_sketch: 'move',
          risk: 'medium',
        },
      ],
      anti_patterns: [],
      status: 'pending',
      created_at: '',
    });

    render(<ServiceAdvisorPanel />);
    fireEvent.click(screen.getByRole('button', { name: /Analyse/ }));

    await waitFor(() => {
      expect(screen.getByText(/split payments out/)).toBeTruthy();
    });
  });
  it('accepts a proposal', async () => {
    const proposal = {
      id: 'sp-1',
      title: 'Add HPA',
      target_service: 'hestia',
      kind: 'k8s',
      files: [],
      change_summary: 'add hpa',
      diff_sketch: '',
      rationale: 'scale',
      risk: 'low',
      effort: 'S',
      test_plan: '',
      status: 'pending',
      created_at: '',
      created_identifier: null,
    };

    vi.mocked(listServiceProposals).mockResolvedValueOnce([proposal]).mockResolvedValue([]);
    vi.mocked(acceptServiceProposal).mockResolvedValue({
      identifier: 'COM-9',
      url: null,
      proposal_id: 'sp-1',
    });

    render(<ServiceAdvisorPanel />);
    await screen.findByText('Add HPA');
    fireEvent.click(screen.getByRole('button', { name: /Accept/ }));

    await waitFor(() => {
      expect(acceptServiceProposal).toHaveBeenCalledWith('sp-1');
      expect(screen.getByText(/Created COM-9/)).toBeTruthy();
    });
  });

  it('dismisses a proposal', async () => {
    const proposal = {
      id: 'sp-1',
      title: 'Add HPA',
      target_service: 'hestia',
      kind: 'k8s',
      files: [],
      change_summary: 'add hpa',
      diff_sketch: '',
      rationale: 'scale',
      risk: 'low',
      effort: 'S',
      test_plan: '',
      status: 'pending',
      created_at: '',
      created_identifier: null,
    };

    vi.mocked(listServiceProposals).mockResolvedValueOnce([proposal]).mockResolvedValue([]);
    vi.mocked(dismissServiceProposal).mockResolvedValue({
      proposal_id: 'sp-1',
      status: 'dismissed',
    });

    render(<ServiceAdvisorPanel />);
    await screen.findByText('Add HPA');
    fireEvent.click(screen.getByRole('button', { name: /Dismiss/ }));

    await waitFor(() => {
      expect(dismissServiceProposal).toHaveBeenCalledWith('sp-1');
    });
  });

  it('refreshes proposals', async () => {
    vi.mocked(listServiceProposals).mockResolvedValue([]);

    render(<ServiceAdvisorPanel />);
    await screen.findByText(/No service proposals yet/);
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));

    await waitFor(() => {
      expect(vi.mocked(listServiceProposals).mock.calls.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows an error when proposal generation fails', async () => {
    vi.mocked(listServiceProposals).mockResolvedValue([]);
    vi.mocked(proposeServiceChanges).mockRejectedValue(
      new Error('Failed to generate service proposals.')
    );

    render(<ServiceAdvisorPanel />);
    fireEvent.change(screen.getByLabelText('Service'), {
      target: { value: 'hestia' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Propose changes/ }));

    const error = await screen.findByText(/Failed to generate service proposals/);
    expect(error).toBeTruthy();
  });

  it('creates a story from a decomposition candidate', async () => {
    vi.mocked(generateDecomposition).mockResolvedValue({
      id: 'dc-1',
      summary: 'split payments out',
      candidates: [
        {
          name: 'hestia-gateway',
          split_from: 'Hestia',
          why: 'gw role',
          principle: 'SRP',
          effort: 'M',
          migration_sketch: 'extract routing',
          risk: 'medium',
        },
      ],
      anti_patterns: [],
      status: 'pending',
      created_at: '',
    });
    vi.mocked(acceptDecompositionCandidate).mockResolvedValue({
      identifier: 'COM-555',
      url: null,
      report_id: 'dc-1',
      candidate_index: 0,
    });

    render(<ServiceAdvisorPanel />);
    fireEvent.click(screen.getByRole('button', { name: /Analyse/ }));
    await screen.findByText(/hestia-gateway/);

    fireEvent.click(screen.getByRole('button', { name: /Create story/ }));
    await waitFor(() => expect(vi.mocked(acceptDecompositionCandidate)).toHaveBeenCalled());

    const [reportId, indexArg] = vi.mocked(acceptDecompositionCandidate).mock.calls[0];
    expect(reportId).toBe('dc-1');
    expect(indexArg).toBe(0);
    const created = await screen.findAllByText(/Created COM-555/);
    expect(created.length).toBeGreaterThan(0);
  });
});
