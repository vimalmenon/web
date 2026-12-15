import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listSchedules, runSchedule, setScheduleEnabled, updateSchedule } from './horaeClient';
import type { CronJob } from './horaeClient';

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
  it('listSchedules unwraps items', async () => {
    vi.mocked(fetch).mockResolvedValue(response({ items: [job] }));

    await expect(listSchedules()).resolves.toEqual([job]);
    expect(fetch).toHaveBeenCalledWith(
      'http://x/api/v1/schedules',
      expect.objectContaining({ headers: {} })
    );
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
