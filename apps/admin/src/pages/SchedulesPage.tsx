import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui';
import {
  isClusterOnlySchedule,
  listSchedules,
  previewSchedule,
  REPORTING_MEDIUM_OPTIONS,
  runSchedule,
  setScheduleEnabled,
  TARGET_OPTIONS,
  TIMEZONE_OPTIONS,
  updateSchedule,
} from '../lib/horaeClient';
import type { CronJob, ScheduleJob, SchedulePreview, ScheduleUpdate } from '../lib/horaeClient';

const hasFiveCronFields = (value: string): boolean =>
  value.trim().split(/\s+/).length === 5 && value.trim().split(/\s+/).every(Boolean);

const isValidCron = (value: string): boolean => hasFiveCronFields(value);

function formatRunTime(run: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(run));
  } catch {
    return run;
  }
}

function statusTone(status: string | null): 'success' | 'warning' | 'neutral' {
  if (status === 'success') return 'success';
  if (status === 'failed') return 'warning';
  return 'neutral';
}

function initialForm(job: CronJob): ScheduleUpdate {
  return {
    cron_expr: job.cron_expr,
    timezone: job.timezone,
    target_type: 'service_command',
    target: job.target,
    reporting_medium: job.reporting_medium,
    reporting_target: job.reporting_target,
    enabled: job.enabled,
  };
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleJob[] | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleUpdate | null>(null);
  const [preview, setPreview] = useState<SchedulePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = async () => {
    setError(false);
    setLoading(true);
    try {
      setSchedules(await listSchedules());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const runAction = async (name: string, action: () => Promise<unknown>) => {
    setBusy(name);
    setError(false);
    try {
      await action();
      await load();
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  const startEditing = (job: CronJob) => {
    setEditing(job.name);
    setForm(initialForm(job));
    setPreview(null);
    setPreviewError(null);
    setPreviewLoading(false);
    setSaveError(null);
  };

  useEffect(() => {
    if (!editing || !form) return;

    setSaveError(null);
    setPreview(null);
    setPreviewError(null);
    if (!hasFiveCronFields(form.cron_expr)) {
      setPreviewLoading(false);
      return;
    }

    setPreviewLoading(true);
    let active = true;
    const timeout = window.setTimeout(() => {
      void previewSchedule({
        cron_expr: form.cron_expr.trim(),
        timezone: form.timezone,
      })
        .then((data) => {
          if (!active) return;
          setPreview(data);
          setPreviewError(null);
          setPreviewLoading(false);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setPreview(null);
          setPreviewError(
            err instanceof Error ? err.message : 'Could not validate this cron expression.'
          );
          setPreviewLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [editing, form?.cron_expr, form?.timezone]);

  const save = async (name: string) => {
    if (!form || !isValidCron(form.cron_expr) || previewLoading || !preview || previewError) return;
    setBusy(name);
    setError(false);
    setSaveError(null);
    try {
      await updateSchedule(name, form);
      setEditing(null);
      setForm(null);
      setPreview(null);
      setPreviewError(null);
      setPreviewLoading(false);
      setSaveError(null);
      await load();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Could not save schedule.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="Schedules"
        description="Scheduled jobs — cron registry and dispatch."
        actions={
          <Button variant="outline" size="sm" onClick={() => void load()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      {error && <ErrorNote onRetry={() => void load()}>Could not load scheduled jobs.</ErrorNote>}

      {loading && schedules === null ? (
        <Card className="mt-6">
          <Skeleton rows={5} />
        </Card>
      ) : schedules && schedules.length === 0 ? (
        <div className="mt-6">
          <EmptyNote>No scheduled jobs are registered.</EmptyNote>
        </div>
      ) : schedules ? (
        <ul className="mt-6 space-y-3">
          {schedules.map((job) => {
            const clusterOnly = isClusterOnlySchedule(job);
            const cronInvalid = form
              ? !isValidCron(form.cron_expr) || Boolean(previewError)
              : false;
            const rowBusy = busy === job.name;

            return (
              <Card as="li" key={`${job.namespace ?? 'horae'}-${job.name}`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="break-words">{job.name}</strong>
                      <Badge tone={job.enabled ? 'success' : 'neutral'}>
                        {job.enabled ? 'enabled' : 'disabled'}
                      </Badge>
                      {clusterOnly ? (
                        <Badge tone="neutral">read-only</Badge>
                      ) : (
                        <Badge tone={statusTone(job.last_status)}>
                          {job.last_status ?? 'no status'}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 break-words font-mono text-sm text-muted">{job.cron_expr}</p>
                    {clusterOnly ? (
                      <>
                        <p className="mt-1 break-words text-xs text-muted">
                          {job.timezone ?? '—'} · namespace: {job.namespace} · last scheduled:{' '}
                          {job.last_schedule_time
                            ? new Date(job.last_schedule_time).toLocaleString()
                            : '—'}
                        </p>
                        <p className="mt-1 break-words text-xs text-muted">
                          Managed by Kubernetes (read-only — not dispatched by Horae)
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="mt-1 break-words text-xs text-muted">
                          {job.timezone} · last run:{' '}
                          {job.last_run_at ? new Date(job.last_run_at).toLocaleString() : '—'} ·{' '}
                          {job.last_duration_ms === null ? '—' : `${job.last_duration_ms} ms`}
                        </p>
                        <p className="mt-1 break-words text-xs text-muted">Target: {job.target}</p>
                      </>
                    )}
                  </div>

                  {!clusterOnly && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto"
                        disabled={rowBusy}
                        onClick={() => {
                          if (window.confirm(`Run ${job.name} now?`)) {
                            void runAction(job.name, () => runSchedule(job.name));
                          }
                        }}
                      >
                        Run now
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto"
                        disabled={rowBusy}
                        onClick={() => {
                          if (!job.enabled || window.confirm(`Disable ${job.name}?`)) {
                            void runAction(job.name, () =>
                              setScheduleEnabled(job.name, !job.enabled)
                            );
                          }
                        }}
                      >
                        {job.enabled ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto"
                        disabled={rowBusy}
                        onClick={() => startEditing(job)}
                      >
                        Edit
                      </Button>
                    </div>
                  )}
                </div>

                {!clusterOnly && editing === job.name && form && (
                  <form
                    className="mt-4 border-t border-border pt-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void save(job.name);
                    }}
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                        Cron expression
                        <ClearableInput
                          value={form.cron_expr}
                          onChange={(cron_expr) => setForm({ ...form, cron_expr })}
                          aria-label="Cron expression"
                          aria-describedby={`${job.name}-cron-error${
                            previewError ? ` ${job.name}-cron-preview-error` : ''
                          }`}
                          aria-invalid={cronInvalid}
                        />
                        <span
                          id={`${job.name}-cron-error`}
                          className={!isValidCron(form.cron_expr) ? 'text-danger' : 'sr-only'}
                        >
                          {!isValidCron(form.cron_expr)
                            ? 'Use exactly five non-empty cron fields.'
                            : ''}
                        </span>
                      </label>

                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                        Timezone
                        <Select
                          value={form.timezone}
                          onChange={(timezone) => setForm({ ...form, timezone })}
                          options={TIMEZONE_OPTIONS}
                          aria-label="Timezone"
                          className="h-11"
                        />
                      </label>

                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                        Target
                        <Select
                          value={form.target}
                          onChange={(target) => setForm({ ...form, target })}
                          options={TARGET_OPTIONS}
                          aria-label="Target"
                          className="h-11"
                        />
                      </label>

                      <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                        Reporting medium
                        <Select
                          value={form.reporting_medium}
                          onChange={(reporting_medium) =>
                            setForm({
                              ...form,
                              reporting_medium:
                                reporting_medium as ScheduleUpdate['reporting_medium'],
                              reporting_target:
                                reporting_medium === 'email' ? form.reporting_target : null,
                            })
                          }
                          options={REPORTING_MEDIUM_OPTIONS}
                          aria-label="Reporting medium"
                          className="h-11"
                        />
                      </label>

                      {form.reporting_medium === 'email' && (
                        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
                          Email recipient
                          <ClearableInput
                            value={form.reporting_target ?? ''}
                            onChange={(reporting_target) => setForm({ ...form, reporting_target })}
                            aria-label="Email recipient"
                          />
                        </label>
                      )}
                    </div>

                    <div className="mt-4 min-w-0 sm:col-span-2 lg:col-span-3" aria-live="polite">
                      <h4 className="text-sm font-semibold">Schedule preview</h4>
                      {!isValidCron(form.cron_expr) ? (
                        <p className="mt-1 text-sm text-muted">
                          Enter a valid five-field cron expression to preview run times.
                        </p>
                      ) : previewLoading ? (
                        <p role="status" className="mt-1 text-sm text-muted">
                          Checking schedule…
                        </p>
                      ) : previewError ? (
                        <div id={`${job.name}-cron-preview-error`} className="mt-2">
                          <ErrorNote>{previewError}</ErrorNote>
                        </div>
                      ) : preview ? (
                        <div className="mt-2 min-w-0">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <p className="break-words text-sm font-medium text-foreground">
                              {preview.description}
                            </p>
                            <Badge size="md">5 upcoming runs</Badge>
                          </div>
                          <p className="mt-1 break-words text-xs text-muted">
                            Next 5 runs in {preview.timezone}:
                          </p>
                          <ol className="mt-2 space-y-1 text-sm text-foreground">
                            {preview.next_runs.map((run) => (
                              <li key={run} className="flex min-w-0 flex-wrap items-center gap-2">
                                <time dateTime={run} className="break-words">
                                  {formatRunTime(run, preview.timezone)}
                                </time>
                                <span className="break-words font-mono text-xs text-muted">
                                  {run}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      ) : null}
                    </div>

                    {saveError && (
                      <div className="mt-4 min-w-0">
                        <ErrorNote>{saveError}</ErrorNote>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        variant="primary"
                        className="h-11 w-full sm:w-auto"
                        disabled={
                          rowBusy ||
                          !isValidCron(form.cron_expr) ||
                          previewLoading ||
                          !preview ||
                          Boolean(previewError)
                        }
                      >
                        Save
                      </Button>
                      <Button
                        className="h-11 w-full sm:w-auto"
                        disabled={rowBusy}
                        onClick={() => {
                          setEditing(null);
                          setForm(null);
                          setPreview(null);
                          setPreviewError(null);
                          setPreviewLoading(false);
                          setSaveError(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}
              </Card>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// SchedulesPage.tsx (audit 2026-12-18). Contrast failures:
// - Header/labels `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1
//   (< 4.5:1) outside white Cards; text-muted on Card bg-surface passes 4.76:1.
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for Cards and inputs.
// Passing: Badge tone text (success/neutral/warning/danger) >= 4.68:1 on tint,
// text-danger #b91c1c on bg-surface 6.47:1, text-foreground 17.85:1.
// Colour-only signalling: none found — enabled/disabled and last-status Badges
// include text labels; error preview uses text-danger + aria-describedby.
