import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  API_BASE,
  isClusterOnlySchedule,
  listSchedules,
  previewSchedule,
  runSchedule,
  ScheduleValidationError,
  setScheduleEnabled,
  TARGET_OPTIONS,
  updateSchedule,
} from './horaeClient';
import type { ClusterCronJob, CronJob } from './horaeClient';

vi.mock('aws-amplify/auth', () => ({
  fetchAuthSession: vi.fn().mockRejectedValue(new Error('none')),
}));

vi.mock('./helios', () => ({
  API_BASE: 'http://x',
  apiHeaders: vi.fn().mockResolvedValue({}),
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

const clusterJob: ClusterCronJob = {
  name: 'homelab-backup',
  namespace: 'backups',
  cron_expr: '0 3 * * *',
  timezone: null,
  enabled: true,
  last_schedule_time: '2026-12-17T03:00:00Z',
};

const response = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn());
});

describe('horaeClient', () => {
  it('lists each schedule target once with its display label', () => {
    expect(TARGET_OPTIONS).toEqual([
      { value: 'classify_story_features', label: 'Classify story features' },
      { value: 'sync_oracle_po_report', label: 'Sync Oracle PO report' },
      { value: 'scope_drift_report', label: 'Scope drift report' },
      { value: 'backlog_cleanup_report', label: 'Backlog cleanup report' },
      { value: 'grooming_pass', label: 'Grooming pass' },
      { value: 'oracle_parameter_review', label: 'Oracle parameter review' },
      { value: 'suggest_next_refresh', label: 'Suggest-next refresh' },
      { value: 'ux_story_generator', label: 'UX story generator' },
      { value: 'mnemosyne_backup', label: 'Mnemosyne backup' },
      { value: 'mnemosyne_restore_check', label: 'Mnemosyne restore check' },
    ]);
  });

  it('listSchedules unwraps items', async () => {
    vi.mocked(fetch).mockResolvedValue(response({ items: [job] }));

    await expect(listSchedules()).resolves.toEqual([job]);
    expect(fetch).toHaveBeenCalledWith(
      'http://x/api/v1/schedules/cluster',
      expect.objectContaining({ headers: {} })
    );
  });

  it('listSchedules returns merged Horae and Kubernetes entries unchanged', async () => {
    const items = [{ ...job, namespace: 'microservices' }, clusterJob];
    vi.mocked(fetch).mockResolvedValue(response({ items }));

    await expect(listSchedules()).resolves.toEqual(items);
  });

  it('distinguishes cluster-only schedules from Horae jobs', () => {
    expect(isClusterOnlySchedule(clusterJob)).toBe(true);
    expect(isClusterOnlySchedule(job)).toBe(false);
  });

  it('updateSchedule sends PUT and unwraps job', async () => {
    vi.mocked(fetch).mockResolvedValue(response({ job }));
    const fields = {
      cron_expr: '0 2 * * *',
      timezone: 'UTC',
      target_type: 'service_command' as const,
      target: 'classify_story_features',
      reporting_medium: 'none' as const,
      reporting_target: null,
      enabled: true,
    };

    await expect(updateSchedule(job.name, fields)).resolves.toEqual(job);

    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect(init?.method).toBe('PUT');
    expect(init?.body).toBe(JSON.stringify(fields));
  });

  it('previewSchedule POSTs input and defaults missing next runs', async () => {
    const input = { cron_expr: '0 2 * * *', timezone: 'UTC' };
    vi.mocked(fetch).mockResolvedValue(
      response({
        cron_expr: input.cron_expr,
        timezone: input.timezone,
        description: 'Every day at 02:00',
      })
    );

    await expect(previewSchedule(input)).resolves.toEqual({
      ...input,
      description: 'Every day at 02:00',
      next_runs: [],
    });
    expect(fetch).toHaveBeenCalledWith(
      `${API_BASE}/api/v1/schedules/preview`,
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
    );
  });

  it('previewSchedule throws validation errors with server detail', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ detail: 'cron expression never fires' }), { status: 400 })
    );

    await expect(previewSchedule({ cron_expr: '0 0 31 2 *', timezone: 'UTC' })).rejects.toEqual(
      expect.objectContaining({
        name: 'ScheduleValidationError',
        status: 400,
        message: 'cron expression never fires',
      })
    );
  });

  it('updateSchedule throws validation errors and still returns successful jobs', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: 'cron expression never fires' }), { status: 400 })
      )
      .mockResolvedValueOnce(response({ job }));
    const fields = {
      cron_expr: '0 2 * * *',
      timezone: 'UTC',
      target_type: 'service_command' as const,
      target: 'classify_story_features',
      reporting_medium: 'none' as const,
      reporting_target: null,
      enabled: true,
    };

    await expect(updateSchedule(job.name, fields)).rejects.toBeInstanceOf(ScheduleValidationError);
    await expect(updateSchedule(job.name, fields)).resolves.toEqual(job);
  });

  it('falls back to the status for non-JSON errors', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response('not json', { status: 500 }));

    await expect(previewSchedule({ cron_expr: '0 2 * * *', timezone: 'UTC' })).rejects.toThrow(
      'Schedules request failed: 500'
    );
  });

  it('setScheduleEnabled PATCHes enabled', async () => {
    vi.mocked(fetch).mockResolvedValue(response({ job }));

    await setScheduleEnabled(job.name, false);

    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect(init?.method).toBe('PATCH');
    expect(init?.body).toBe(JSON.stringify({ enabled: false }));
  });

  it('runSchedule POSTs to /run', async () => {
    vi.mocked(fetch).mockResolvedValue(response({ job, status: 'queued' }));

    await runSchedule(job.name);

    expect(vi.mocked(fetch).mock.calls[0][0]).toBe(
      'http://x/api/v1/schedules/story-classifier/run'
    );
    expect(vi.mocked(fetch).mock.calls[0][1]?.method).toBe('POST');
  });
});
