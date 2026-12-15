import { describe, expect, it } from 'vitest';
import type { ScopeAllocations, ScopeQuotaResponse } from './oracle';
import { buildQuotaSummary, formatPct, quotaStatus, quotaStatusText } from './scopeQuota';

const allocations: ScopeAllocations = {
  admin: 20,
  vimalmenon: 30,
  completeautomate: 50,
};

const quota: ScopeQuotaResponse = {
  window_days: 30,
  tolerance_pct: 10,
  total_stories: 10,
  profiles: [
    {
      name: 'admin',
      target_pct: 20,
      actual_pct: 30,
      actual_count: 3,
      delta_pct: 10,
      on_target: false,
    },
    {
      name: 'vimalmenon',
      target_pct: 30,
      actual_pct: 18.9,
      actual_count: 2,
      delta_pct: -11.1,
      on_target: true,
    },
    {
      name: 'completeautomate',
      target_pct: 50,
      actual_pct: 51.1,
      actual_count: 5,
      delta_pct: 1.1,
      on_target: true,
    },
  ],
  untagged_count: 1,
  untagged_pct: 10,
};

describe('scope quota helpers', () => {
  it('uses an inclusive tolerance boundary', () => {
    expect(quotaStatus(30, 20)).toBe('on-target');
    expect(quotaStatus(10, 20)).toBe('on-target');
    expect(quotaStatus(30.1, 20)).toBe('off-target');
    expect(quotaStatus(9, 20)).toBe('off-target');
    expect(quotaStatus(20, 20)).toBe('on-target');
    expect(quotaStatusText(30.1, 20)).toBe('Off target');
  });

  it('treats non-finite values as zero', () => {
    expect(quotaStatus(Number.NaN, Number.POSITIVE_INFINITY)).toBe('on-target');
  });

  it('formats percentages with at most one decimal place', () => {
    expect(formatPct(20)).toBe('20%');
    expect(formatPct(33.3)).toBe('33.3%');
    expect(formatPct(33)).toBe('33%');
    expect(formatPct(0)).toBe('0%');
  });

  it('builds ordered summary lines and uses client-side status calculation', () => {
    const summary = buildQuotaSummary(allocations, quota, { admin: 'Operations' });

    expect(summary.lines).toEqual([
      {
        name: 'admin',
        label: 'Operations',
        targetPct: 20,
        actualPct: 30,
        actualCount: 3,
        deltaPct: 10,
        status: 'on-target',
        statusLabel: 'On target',
      },
      {
        name: 'vimalmenon',
        label: 'Vimal Menon',
        targetPct: 30,
        actualPct: 18.9,
        actualCount: 2,
        deltaPct: -11.1,
        status: 'off-target',
        statusLabel: 'Off target',
      },
      {
        name: 'completeautomate',
        label: 'Complete Automate',
        targetPct: 50,
        actualPct: 51.1,
        actualCount: 5,
        deltaPct: 1.1,
        status: 'on-target',
        statusLabel: 'On target',
      },
    ]);
    expect(summary.totalStories).toBe(10);
    expect(summary.untaggedCount).toBe(1);
    expect(summary.untaggedPct).toBe(10);
    expect(summary.hasData).toBe(true);
  });

  it('falls back to allocations and zero actuals without quota data', () => {
    const summary = buildQuotaSummary(allocations, null);

    expect(
      summary.lines.map(({ name, targetPct, actualPct, status }) => ({
        name,
        targetPct,
        actualPct,
        status,
      }))
    ).toEqual([
      { name: 'admin', targetPct: 20, actualPct: 0, status: 'off-target' },
      { name: 'vimalmenon', targetPct: 30, actualPct: 0, status: 'off-target' },
      { name: 'completeautomate', targetPct: 50, actualPct: 0, status: 'off-target' },
    ]);
    expect(summary.totalStories).toBe(0);
    expect(summary.hasData).toBe(false);
  });
});
