import type { BacklogItem, StorySpecs } from './helios';
import { STORY_STATE } from './po';

export interface QaInboxItem {
  identifier: string;
  title: string;
  parent: string | null;
  implementer: string | null;
  waitingSince: string | null;
  hasAcceptanceCriteria: boolean;
  evidenceCount: number;
}

export interface QaMetrics {
  awaitingReview: number;
  passed: number;
  failed: number;
  avgHoursInReview: number | null;
}

export interface QaLedgerEntry {
  identifier: string;
  verdict: 'pass' | 'fail';
  reviewer: string | null;
  reviewedAt: string | null;
  findings: string;
}

export interface QaDerived {
  inbox: QaInboxItem[];
  metrics: QaMetrics;
  ledger: QaLedgerEntry[];
}

export function isAbsoluteHttpUrl(value: string): boolean {
  if (!/^https?:\/\/[^/?#]/i.test(value) || /[\s\\]/.test(value)) return false;

  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function resolveAcceptanceCriteria(
  description: string | null | undefined,
  structured: string
): { criteria: string; source: 'structured' | 'legacy' | 'none' } {
  const trimmed = structured.trim();
  if (trimmed) return { criteria: trimmed, source: 'structured' };
  const match = (description ?? '').match(
    /^[ \t]*##(?:[ \t]+\d+\.)?[ \t]+acceptance[ \t]+criteria[ \t]*\r?\n([\s\S]*?)(?=^[ \t]*#{1,2}[ \t]|(?![\s\S]))/im
  );
  const criteria = match?.[1]?.trim() ?? '';
  return { criteria, source: criteria ? 'legacy' : 'none' };
}

export function validateVerdict(
  verdict: 'pass' | 'fail',
  evidence: string[],
  findings: string
): string | null {
  if (verdict === 'pass') {
    if (evidence.length === 0) return 'Add a QA evidence link before signing off.';
    if (!evidence.every(isAbsoluteHttpUrl))
      return 'QA evidence links must be absolute http(s) URLs.';
  } else if (!findings.trim()) {
    return 'Add findings before sending this story back.';
  }

  return null;
}

function timestamp(value: string | null | undefined): number | null {
  const parsed = Date.parse(value ?? '');
  return Number.isFinite(parsed) ? parsed : null;
}

export function deriveQa(backlog: BacklogItem[], specs: StorySpecs[]): QaDerived {
  const specsById = new Map(specs.map((spec) => [spec.identifier, spec]));
  const inbox = backlog
    .filter((item) => item.state === STORY_STATE.IN_REVIEW)
    .map((item) => {
      const spec = specsById.get(item.identifier);
      return {
        identifier: item.identifier,
        title: item.title,
        parent: item.parent,
        implementer: item.finished_by_agent ?? item.picked_by_agent ?? item.assignee,
        waitingSince: spec?.submitted_for_review_at ?? null,
        hasAcceptanceCriteria: Boolean(
          resolveAcceptanceCriteria(item.description, spec?.acceptance_criteria ?? '').criteria
        ),
        evidenceCount: (spec?.qa_evidence ?? spec?.test_evidence ?? []).length,
      };
    })
    .sort((a, b) => (timestamp(a.waitingSince) ?? 0) - (timestamp(b.waitingSince) ?? 0));

  const ledger: QaLedgerEntry[] = [];
  let passed = 0;
  let failed = 0;
  let totalReviewMs = 0;
  let timedReviews = 0;

  for (const spec of specs) {
    const verdict = spec.qa_verdict;
    if (verdict !== 'pass' && verdict !== 'fail') continue;

    if (verdict === 'pass') passed += 1;
    else failed += 1;

    const reviewed = timestamp(spec.qa_reviewed_at);
    const submitted = timestamp(spec.submitted_for_review_at);
    if (reviewed !== null && submitted !== null && reviewed >= submitted) {
      totalReviewMs += reviewed - submitted;
      timedReviews += 1;
    }

    ledger.push({
      identifier: spec.identifier,
      verdict,
      reviewer: spec.qa_reviewer ?? null,
      reviewedAt: spec.qa_reviewed_at ?? null,
      findings: spec.qa_findings ?? '',
    });
  }

  ledger.sort((a, b) => {
    const left = timestamp(a.reviewedAt);
    const right = timestamp(b.reviewedAt);
    if (left === null) return right === null ? 0 : 1;
    return right === null ? -1 : right - left;
  });

  return {
    inbox,
    metrics: {
      awaitingReview: inbox.length,
      passed,
      failed,
      avgHoursInReview: timedReviews === 0 ? null : totalReviewMs / timedReviews / 3_600_000,
    },
    ledger,
  };
}
