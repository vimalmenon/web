import type { Tone } from './ui';
import type { AgentOutcome } from '../lib/agentSelfImprovement';

export function percent(rate: number | null): string {
  if (rate === null || Number.isNaN(rate)) return 'No verdict data';
  return `${Math.round(rate * 100)}%`;
}

export function formatTimestamp(value: string | null): string {
  if (!value) return 'Never';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

export function evidenceLinks(outcome: AgentOutcome): string[] {
  const candidates = [outcome.evidence_url, ...(outcome.evidence_links ?? [])];
  return Array.from(new Set(candidates.filter((value): value is string => isHttpUrl(value))));
}

export function signalTone(signal: string): Tone {
  const normalized = signal.toLowerCase();
  if (normalized === 'accepted' || normalized === 'correct') return 'success';
  if (normalized === 'rejected' || normalized === 'incorrect') return 'warning';
  return 'neutral';
}
