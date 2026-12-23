import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SchedulesPage from './SchedulesPage';
import { chooseSelectOption } from '../test/select';
import {
  listSchedules,
  previewSchedule,
  runSchedule,
  setScheduleEnabled,
  updateSchedule,
} from '../lib/horaeClient';
import type { ClusterCronJob, CronJob } from '../lib/horaeClient';

vi.mock('../lib/horaeClient', async (importOriginal) => ({
  isClusterOnlySchedule: (await importOriginal<typeof import('../lib/horaeClient')>())
    .isClusterOnlySchedule,
  listSchedules: vi.fn(),
  previewSchedule: vi.fn(),
  updateSchedule: vi.fn(),
  setScheduleEnabled: vi.fn(),
  runSchedule: vi.fn(),
  TARGET_OPTIONS: [{ value: 'classify_story_features', label: 'Classify story features' }],
  TIMEZONE_OPTIONS: ['Asia/Hong_Kong', 'UTC'],
  REPORTING_MEDIUM_OPTIONS: [{ value: 'none', label: 'None' }],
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

const clusterJob = {
  name: 'homelab-backup',
  namespace: 'backups',
  cron_expr: '0 3 * * *',
  timezone: null,
  enabled: true,
  last_schedule_time: '2026-12-17T03:00:00Z',
} satisfies ClusterCronJob;

const disabledClusterJob: ClusterCronJob = {
  ...clusterJob,
  enabled: false,
  last_schedule_time: null,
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
  vi.mocked(previewSchedule).mockResolvedValue({
    cron_expr: '0 2 * * *',
    timezone: 'UTC',
    description: 'Every day at 02:00',
    next_runs: [
      '2026-12-17T02:00:00+00:00',
      '2026-12-18T02:00:00+00:00',
      '2026-12-19T02:00:00+00:00',
      '2026-12-20T02:00:00+00:00',
      '2026-12-21T02:00:00+00:00',
    ],
  });
});

afterEach(cleanup);

describe('SchedulesPage', () => {
  it('renders job names', async () => {
    render(<SchedulesPage />);

    expect(await screen.findByText('story-classifier')).toBeTruthy();
    expect(screen.getByText('oracle-po-sync')).toBeTruthy();
  });

  it('renders Kubernetes schedules alongside Horae jobs without Horae controls', async () => {
    const clusterJobs = [
      { ...clusterJob, name: 'arachne', namespace: 'crawlers' },
      clusterJob,
      { ...disabledClusterJob, name: 'bad-request-report', namespace: 'monitoring' },
    ];
    vi.mocked(listSchedules).mockResolvedValue([
      { ...job, namespace: 'microservices' },
      ...clusterJobs,
    ]);

    render(<SchedulesPage />);

    await screen.findByText(job.name);
    const [horaeItem, ...clusterItems] = screen.getAllByRole('listitem');
    const horaeRow = within(horaeItem);
    expect(horaeRow.getByText(/UTC · last run:/)).toBeTruthy();
    expect(horaeRow.getByRole('button', { name: 'Run now' })).toBeTruthy();
    expect(horaeRow.getByRole('button', { name: 'Disable' })).toBeTruthy();
    expect(horaeRow.getByRole('button', { name: 'Edit' })).toBeTruthy();

    expect(clusterItems).toHaveLength(clusterJobs.length);
    for (const [index, schedule] of clusterJobs.entries()) {
      const row = within(clusterItems[index]);
      expect(row.getByText(schedule.name)).toBeTruthy();
      expect(row.getByText('read-only')).toBeTruthy();
      expect(row.getByText(new RegExp(`namespace: ${schedule.namespace}`))).toBeTruthy();
      expect(row.getByText(/Managed by Kubernetes/)).toBeTruthy();
      expect(row.queryByText(/Target:|last run:|no status/)).toBeNull();
      expect(row.queryByRole('button')).toBeNull();
    }
    expect(
      within(clusterItems[1]).getByText(new Date(clusterJob.last_schedule_time).toLocaleString(), {
        exact: false,
      })
    ).toBeTruthy();
  });

  it('shows a disabled Kubernetes schedule with missing timezone and last scheduled time', async () => {
    vi.mocked(listSchedules).mockResolvedValue([disabledClusterJob]);

    render(<SchedulesPage />);

    const row = within(await screen.findByRole('listitem'));
    expect(row.getByText('disabled')).toBeTruthy();
    expect(row.getByText('— · namespace: backups · last scheduled: —')).toBeTruthy();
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
    expect(await screen.findByText('Every day at 02:00')).toBeTruthy();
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
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);
    expect(previewSchedule).not.toHaveBeenCalled();
    expect(updateSchedule).not.toHaveBeenCalled();
  });

  it('renders the description and five next runs in the job timezone', async () => {
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    expect(await screen.findByText('Every day at 02:00')).toBeTruthy();
    expect(previewSchedule).toHaveBeenCalledWith({ cron_expr: '0 * * * *', timezone: 'UTC' });
    expect(screen.getAllByRole('listitem')).toHaveLength(2 + 5);
    expect(screen.getAllByRole('listitem')[0].querySelector('time')).toBeTruthy();
    expect(screen.getByText('Next 5 runs in UTC:')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false);
  });

  it('shows preview errors for never-fire expressions and blocks save', async () => {
    vi.mocked(previewSchedule).mockRejectedValueOnce(new Error('cron expression never fires'));
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    fireEvent.change(screen.getByLabelText('Cron expression'), {
      target: { value: '0 0 31 2 *' },
    });

    expect((await screen.findByRole('alert')).textContent).toContain('cron expression never fires');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);
    expect(updateSchedule).not.toHaveBeenCalled();
  });

  it('shows loading while preview is pending', async () => {
    let resolvePreview: ((value: Awaited<ReturnType<typeof previewSchedule>>) => void) | undefined;
    vi.mocked(previewSchedule).mockReturnValue(
      new Promise((resolve) => {
        resolvePreview = resolve;
      })
    );
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    fireEvent.change(screen.getByLabelText('Cron expression'), {
      target: { value: '0 2 * * *' },
    });

    expect((await screen.findByRole('status')).textContent).toContain('Checking schedule…');
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', true);
    resolvePreview?.({
      cron_expr: '0 2 * * *',
      timezone: 'UTC',
      description: 'Every day at 02:00',
      next_runs: [
        '2026-12-17T02:00:00+00:00',
        '2026-12-18T02:00:00+00:00',
        '2026-12-19T02:00:00+00:00',
        '2026-12-20T02:00:00+00:00',
        '2026-12-21T02:00:00+00:00',
      ],
    });
    expect(await screen.findByText('Every day at 02:00')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty('disabled', false);
  });

  it('re-previews when timezone changes', async () => {
    vi.mocked(previewSchedule).mockImplementation(async (input) => ({
      cron_expr: input.cron_expr,
      timezone: input.timezone,
      description: 'Every hour',
      next_runs: [
        '2026-12-17T00:00:00+00:00',
        '2026-12-17T01:00:00+00:00',
        '2026-12-17T02:00:00+00:00',
        '2026-12-17T03:00:00+00:00',
        '2026-12-17T04:00:00+00:00',
      ],
    }));
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    await screen.findByText('Every hour');
    await chooseSelectOption(screen.getByRole('combobox', { name: 'Timezone' }), 'Asia/Hong_Kong');

    await waitFor(() =>
      expect(previewSchedule).toHaveBeenCalledWith({
        cron_expr: '0 * * * *',
        timezone: 'Asia/Hong_Kong',
      })
    );
    expect(await screen.findByText('Next 5 runs in Asia/Hong_Kong:')).toBeTruthy();
    expect(screen.getAllByRole('listitem')[2].textContent).toContain('09:00');
  });

  it('surfaces inline save errors and keeps the form open', async () => {
    vi.mocked(updateSchedule).mockRejectedValueOnce(new Error('cron expression never fires'));
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    await screen.findByText('Every day at 02:00');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect((await screen.findByRole('alert')).textContent).toContain('cron expression never fires');
    expect(screen.getByLabelText('Cron expression')).toBeTruthy();
  });

  it('keeps preview text responsive', async () => {
    render(<SchedulesPage />);
    await screen.findByText('story-classifier');
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    const description = await screen.findByText('Every day at 02:00');
    expect(description.className).not.toMatch(/text-\[(?:10|11)px\]/);
  });
});
