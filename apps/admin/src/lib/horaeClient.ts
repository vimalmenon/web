import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export { API_BASE };

export interface CronJob {
  name: string;
  namespace?: string;
  cron_expr: string;
  timezone: string;
  enabled: boolean;
  target_type: 'http' | 'service_command';
  target: string;
  reporting_medium: 'telegram' | 'email' | 'none';
  reporting_target: string | null;
  last_run_at: string | null;
  last_status: string | null;
  last_duration_ms: number | null;
  created_at: string;
  updated_at: string;
}

export interface ClusterCronJob {
  name: string;
  namespace: string;
  cron_expr: string;
  timezone: string | null;
  enabled: boolean;
  last_schedule_time: string | null;
}

export type ScheduleJob = CronJob | ClusterCronJob;

export function isClusterOnlySchedule(job: ScheduleJob): job is ClusterCronJob {
  return !('target_type' in job);
}

export interface ScheduleUpdate {
  cron_expr: string;
  timezone: string;
  target_type: 'http' | 'service_command';
  target: string;
  reporting_medium: 'telegram' | 'email' | 'none';
  reporting_target: string | null;
  enabled: boolean;
}

export interface DispatchResult {
  job: CronJob;
  status: string;
  last_run_at: string | null;
  last_duration_ms: number | null;
  report_status: string | null;
  body: Record<string, unknown> | null;
  error: string | null;
}

export interface SchedulePreview {
  cron_expr: string;
  timezone: string;
  description: string;
  next_runs: string[];
}

export class ScheduleValidationError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ScheduleValidationError';
    this.status = status;
  }
}

export const TARGET_OPTIONS = [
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
] as const;

export const TIMEZONE_OPTIONS = ['Asia/Hong_Kong', 'UTC'] as const;

export const REPORTING_MEDIUM_OPTIONS = [
  { value: 'telegram', label: 'Telegram' },
  { value: 'email', label: 'Email' },
  { value: 'none', label: 'None' },
] as const;

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_BASE}/api/v1/schedules${path}`, {
    ...init,
    headers: await apiHeaders(init?.body ? { 'Content-Type': 'application/json' } : undefined),
  });
  if (!response.ok) {
    let detailMessage = '';
    try {
      const body = (await response.json()) as {
        detail?: string | { message?: string; detail?: string };
      };
      const detail = body.detail;
      detailMessage =
        typeof detail === 'string' ? detail : (detail?.message ?? detail?.detail ?? '');
    } catch {
      detailMessage = '';
    }
    throw new ScheduleValidationError(
      detailMessage || `Schedules request failed: ${response.status}`,
      response.status
    );
  }
  return response;
}

export async function listSchedules(): Promise<ScheduleJob[]> {
  const response = await request('/cluster');
  return unwrapListResponse<ScheduleJob>(await response.json());
}

export async function getSchedule(name: string): Promise<CronJob> {
  const response = await request(`/${encodeURIComponent(name)}`);
  return (await response.json()) as CronJob;
}

export async function previewSchedule(input: {
  cron_expr: string;
  timezone: string;
}): Promise<SchedulePreview> {
  const response = await request('/preview', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  const data = (await response.json()) as Partial<SchedulePreview>;
  return {
    cron_expr: data.cron_expr ?? input.cron_expr,
    timezone: data.timezone ?? input.timezone,
    description: data.description ?? '',
    next_runs: data.next_runs ?? [],
  };
}

export async function updateSchedule(name: string, fields: ScheduleUpdate): Promise<CronJob> {
  const response = await request(`/${encodeURIComponent(name)}`, {
    method: 'PUT',
    body: JSON.stringify(fields),
  });
  return ((await response.json()) as { job: CronJob }).job;
}

export async function setScheduleEnabled(name: string, enabled: boolean): Promise<CronJob> {
  const response = await request(`/${encodeURIComponent(name)}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabled }),
  });
  return ((await response.json()) as { job: CronJob }).job;
}

export async function runSchedule(name: string): Promise<DispatchResult> {
  const response = await request(`/${encodeURIComponent(name)}/run`, {
    method: 'POST',
  });
  return (await response.json()) as DispatchResult;
}
