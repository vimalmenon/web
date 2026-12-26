import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Select,
  Skeleton,
  Textarea,
  type Tone,
} from './ui';
import {
  listQaGaps,
  scanQaGaps,
  triageQaGap,
  type QaGap,
  type QaGapCategory,
  type QaGapSeverity,
  type QaGapStatus,
  type QaGapTriageAction,
} from '../lib/qaGaps';

const categoryLabels: Record<QaGapCategory, string> = {
  missing_acceptance_criteria: 'Missing acceptance criteria',
  undocumented_business_flow: 'Undocumented business flow',
  untested_edge_case: 'Untested edge case',
  business_logic_mismatch: 'Business-logic mismatch',
};

const categoryTone: Record<QaGapCategory, Tone> = {
  missing_acceptance_criteria: 'warning',
  undocumented_business_flow: 'info',
  untested_edge_case: 'warning',
  business_logic_mismatch: 'danger',
};

const severityTone: Record<QaGapSeverity, Tone> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

const statusTone: Record<QaGapStatus, Tone> = {
  open: 'warning',
  accepted: 'success',
  dismissed: 'neutral',
};

const categoryOptions = [
  { value: '', label: 'All categories' },
  ...Object.entries(categoryLabels).map(([value, label]) => ({ value, label })),
];

const statusOptions = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'dismissed', label: 'Dismissed' },
];

export default function QaGapRegister() {
  const [gaps, setGaps] = useState<QaGap[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<string>('');
  const [status, setStatus] = useState<string>('');

  const loadGaps = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setGaps(await listQaGaps({ limit: 200 }));
    } catch {
      setLoadError('Could not load the QA gap register.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGaps();
  }, [loadGaps]);

  async function runScan() {
    setScanning(true);
    setScanMessage(null);
    setActionError(null);
    try {
      const result = await scanQaGaps();
      setScanMessage(
        `Scan complete: ${result.created} new, ${result.updated} updated, ${result.suppressed} suppressed.`
      );
      await loadGaps();
    } catch (error) {
      setScanMessage(error instanceof Error ? error.message : 'Could not run the QA gap scanner.');
    } finally {
      setScanning(false);
    }
  }

  async function triage(gap: QaGap, action: QaGapTriageAction) {
    const note = (notes[gap.id] ?? '').trim();
    setActionError(null);
    setPendingId(gap.id);
    try {
      const updated = await triageQaGap(gap.id, action, note);
      setGaps((current) => current.map((row) => (row.id === gap.id ? updated : row)));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not triage this gap.');
    } finally {
      setPendingId(null);
    }
  }

  const visibleGaps = useMemo(
    () =>
      gaps.filter(
        (gap) => (!category || gap.category === category) && (!status || gap.status === status)
      ),
    [gaps, category, status]
  );

  return (
    <Card as="section" className="min-w-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">Gap register</h2>
          <p className="mt-1 break-words text-sm text-muted">
            QA scanner findings are logged here for product-owner triage. Nothing is auto-filed as a
            story.
          </p>
        </div>
        <Button variant="primary" size="sm" onClick={() => void runScan()} disabled={scanning}>
          <RefreshCw aria-hidden className="h-3.5 w-3.5" />
          {scanning ? 'Scanning…' : 'Run gap scan'}
        </Button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="qa-gap-category" className="text-xs font-medium text-muted">
            Category
          </label>
          <Select
            id="qa-gap-category"
            aria-label="Filter gaps by category"
            value={category}
            onChange={setCategory}
            options={categoryOptions}
            className="w-full sm:w-56"
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor="qa-gap-status" className="text-xs font-medium text-muted">
            Status
          </label>
          <Select
            id="qa-gap-status"
            aria-label="Filter gaps by status"
            value={status}
            onChange={setStatus}
            options={statusOptions}
            className="w-full sm:w-40"
          />
        </div>
      </div>

      {scanMessage && (
        <p role="status" className="mt-3 break-words text-sm text-muted">
          {scanMessage}
        </p>
      )}
      {actionError && (
        <div className="mt-3">
          <ErrorNote>{actionError}</ErrorNote>
        </div>
      )}

      {loading ? (
        <div className="mt-4">
          <Skeleton rows={3} />
        </div>
      ) : loadError ? (
        <div className="mt-4">
          <ErrorNote onRetry={() => void loadGaps()}>{loadError}</ErrorNote>
        </div>
      ) : visibleGaps.length === 0 ? (
        <div className="mt-4">
          <EmptyNote>No gaps match these filters.</EmptyNote>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {visibleGaps.map((gap) => (
            <li key={gap.id}>
              <Card as="div" className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={categoryTone[gap.category]}>{categoryLabels[gap.category]}</Badge>
                  <Badge tone={severityTone[gap.severity]}>{gap.severity}</Badge>
                  <Badge tone={statusTone[gap.status]}>{gap.status}</Badge>
                  {gap.subject_id && (
                    <span className="break-words text-xs text-muted">{gap.subject_id}</span>
                  )}
                </div>
                <h3 className="mt-2 break-words text-sm font-semibold">{gap.title}</h3>
                {gap.description && (
                  <p className="mt-1 break-words text-sm text-muted">{gap.description}</p>
                )}
                {gap.evidence && (
                  <p className="mt-1 break-all text-xs text-muted">Evidence: {gap.evidence}</p>
                )}
                {gap.triage_note && (
                  <p className="mt-2 break-words text-sm">Triage note: {gap.triage_note}</p>
                )}
                <label
                  htmlFor={`qa-gap-note-${gap.id}`}
                  className="mt-3 block text-xs font-medium text-muted"
                >
                  Triage note
                </label>
                <Textarea
                  id={`qa-gap-note-${gap.id}`}
                  value={notes[gap.id] ?? ''}
                  onChange={(value) => setNotes((current) => ({ ...current, [gap.id]: value }))}
                  rows={2}
                  placeholder="Add context for accepting or dismissing this gap"
                  className="mt-1"
                />
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {gap.status === 'open' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={pendingId === gap.id}
                        onClick={() => void triage(gap, 'accept')}
                      >
                        <Check aria-hidden className="h-3.5 w-3.5" />
                        Accept gap
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pendingId === gap.id || !(notes[gap.id] ?? '').trim()}
                        onClick={() => void triage(gap, 'dismiss')}
                      >
                        <X aria-hidden className="h-3.5 w-3.5" />
                        Dismiss gap
                      </Button>
                    </>
                  )}
                  {gap.status !== 'open' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pendingId === gap.id}
                      onClick={() => void triage(gap, 'reopen')}
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
