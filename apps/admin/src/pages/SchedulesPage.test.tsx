import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SchedulesPage from './SchedulesPage';
import { listSchedules, runSchedule, setScheduleEnabled, updateSchedule } from '../lib/horaeClient';
import type { CronJob } from '../lib/horaeClient';

vi.mock('../lib/horaeClient', () => ({
  listSchedules: vi.fn(),
  updateSchedule: vi.fn(),
  setScheduleEnabled: vi.fn(),
  runSchedule: vi.fn(),
  TARGET_OPTIONS: [],
  TIMEZONE_OPTIONS: [],
  REPORTING_MEDIUM_OPTIONS: [],
}));

const job: CronJob = {
  name: 'story-classifier',
  cron_expr: '0 * * * *',
  timezone: 'UTC',
  enabled: true,
  target_type: 'service_command',
  target: 'classify_story_features',
  reporting_medium: 'none',
  reporting_target: null,
  last_run_at: null,
  last_status: null,
  last_duration_ms: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const disabledJob: CronJob = {
  ...job,
  name: 'oracle-po-sync',
  enabled: false,
  target: 'sync_oracle_po_report',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listSchedules).mockResolvedValue([job, disabledJob]);
  vi.mocked(runSchedule).mockResolvedValue({
    job,
    status: 'queued',
    last_run_at: null,
    last_duration_ms: null,
    report_status: null,
    body: null,
    error: null,
  });
  vi.mocked(setScheduleEnabled).mockResolvedValue(job);
  vi.mocked(updateSchedule).mockResolvedValue(job);
});

afterEach(cleanup);

describe('SchedulesPage', () => {
  it('renders job names', async () => {
    render(<SchedulesPage />);

    expect(await screen.findByText('story-classifier')).toBeTruthy();
    expect(screen.getByText('oracle-po-sync')).toBeTruthy();
  });

  it('shows loading skeleton before the list', async () => {
    let resolve: ((jobs: CronJob[]) => void) | undefined;
    vi.mocked(listSchedules).mockReturnValue(
      new Promise<CronJob[]>((finish) => {
        resolve = finish;
      })
    );

    render(<SchedulesPage />);

    expect(document.querySelector('[aria-busy="true"]')).toBeTruthy();
    resolve?.([job]);
    expect(await screen.findByText('story-classifier')).toBeTruthy();
  });

  it('shows empty state', async () => {
    vi.mocked(listSchedules).mockResolvedValue([]);

    render(<SchedulesPage />);

    expect(await screen.findByText('No scheduled jobs are registered.')).toBeTruthy();
  });

  it('shows error state', async () => {
    vi.mocked(listSchedules).mockRejectedValue(new Error('boom'));

    render(<SchedulesPage />);

    expect(await screen.findByText('Could not load scheduled jobs.')).toBeTruthy();
  });

  it('enables and disables jobs', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true)
    );
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');

    fireEvent.click(screen.getByRole('button', { name: 'Disable' }));
    expect(setScheduleEnabled).toHaveBeenCalledWith('story-classifier', false);

    fireEvent.click(screen.getByRole('button', { name: 'Enable' }));
    expect(setScheduleEnabled).toHaveBeenCalledWith('oracle-po-sync', true);
  });

  it('runs a job now', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true)
    );
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');

    fireEvent.click(screen.getAllByRole('button', { name: 'Run now' })[0]);

    expect(runSchedule).toHaveBeenCalledWith('story-classifier');
  });

  it('opens edit form and saves', async () => {
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(screen.getByLabelText('Cron expression')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Cron expression'), {
      target: { value: '0 2 * * *' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(updateSchedule).toHaveBeenCalledWith(
      'story-classifier',
      expect.objectContaining({ cron_expr: '0 2 * * *' })
    );
  });

  it('blocks save for an invalid cron expression', async () => {
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    fireEvent.change(screen.getByLabelText('Cron expression'), {
      target: { value: 'not-a-cron' },
    });

    expect(screen.getByText('Use exactly five non-empty cron fields.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    expect(updateSchedule).not.toHaveBeenCalled();
  });
});
