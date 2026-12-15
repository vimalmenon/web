import type { ScopeAllocations, ScopeQuotaResponse } from './oracle';

export const QUOTA_TOLERANCE_PCT = 10;

export type QuotaStatus = 'on-target' | 'off-target';

function finiteOrZero(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function quotaStatus(
  actualPct: number,
  targetPct: number,
  tolerancePct = QUOTA_TOLERANCE_PCT
): QuotaStatus {
  return Math.abs(finiteOrZero(actualPct) - finiteOrZero(targetPct)) > finiteOrZero(tolerancePct)
    ? 'off-target'
    : 'on-target';
}

export function quotaStatusText(
  actualPct: number,
  targetPct: number,
  tolerancePct = QUOTA_TOLERANCE_PCT
): string {
  return quotaStatus(actualPct, targetPct, tolerancePct) === 'on-target'
    ? 'On target'
    : 'Off target';
}

export function formatPct(value: number): string {
  const safeValue = finiteOrZero(value);
  return `${Number.isInteger(safeValue) ? safeValue : safeValue.toFixed(1).replace(/\.0$/, '')}%`;
}

export interface QuotaSummaryLine {
  name: string;
  label: string;
  targetPct: number;
  actualPct: number;
  actualCount: number;
  deltaPct: number;
  status: QuotaStatus;
  statusLabel: string;
}

export interface QuotaSummary {
  lines: QuotaSummaryLine[];
  totalStories: number;
  untaggedCount: number;
  untaggedPct: number;
  windowDays: number;
  tolerancePct: number;
  hasData: boolean;
}

const ALLOCATION_ORDER = ['admin', 'vimalmenon', 'completeautomate'] as const;

const DEFAULT_LABELS: Record<string, string> = {
  admin: 'Admin',
  vimalmenon: 'Vimal Menon',
  completeautomate: 'Complete Automate',
};

export function buildQuotaSummary(
  allocations: ScopeAllocations,
  quota: ScopeQuotaResponse | null,
  labels: Record<string, string> = {}
): QuotaSummary {
  const tolerancePct = quota?.tolerance_pct ?? QUOTA_TOLERANCE_PCT;
  const lines = ALLOCATION_ORDER.map((name) => {
    const profile = quota?.profiles.find((item) => item.name === name);
    const targetPct = profile?.target_pct ?? allocations[name];
    const actualPct = profile?.actual_pct ?? 0;
    const actualCount = profile?.actual_count ?? 0;
    const deltaPct = profile?.delta_pct ?? 0;
    const status = quotaStatus(actualPct, targetPct, tolerancePct);
    return {
      name,
      label: labels[name] ?? DEFAULT_LABELS[name],
      targetPct,
      actualPct,
      actualCount,
      deltaPct,
      status,
      statusLabel: quotaStatusText(actualPct, targetPct, tolerancePct),
    };
  });

  const totalStories = quota?.total_stories ?? 0;
  return {
    lines,
    totalStories,
    untaggedCount: quota?.untagged_count ?? 0,
    untaggedPct: quota?.untagged_pct ?? 0,
    windowDays: quota?.window_days ?? 30,
    tolerancePct,
    hasData: totalStories > 0,
  };
}
