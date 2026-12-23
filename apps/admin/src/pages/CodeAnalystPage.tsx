import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  acceptCodeSuggestion,
  analyzeCode,
  approveCodeFinding,
  dismissCodeFinding,
  dismissCodeSuggestion,
  getCodeCoverage,
  getWikiArticle,
  listCodeAnalyses,
  listCodeFindings,
  listCodeSweepRuns,
  listCodeSuggestions,
  suggestCodeStories,
} from '../lib/helios';
import type {
  CodeAnalysis,
  CodeCoverage,
  CodeFinding,
  CodeSweepRun,
  CodeSuggestion,
} from '../lib/helios';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
  Tabs,
} from '../components/ui';
import CodeCoveragePanel from '../components/CodeCoveragePanel';
import CodeFindingRow from '../components/CodeFindingRow';
import CodeMarkersSection from '../components/CodeMarkersSection';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import ServiceAdvisorPanel from '../components/ServiceAdvisorPanel';
import { usePageProfile, type PageProfileScope } from '../lib/profileScope';

const backendStandards = [
  'pytest with bare asyncio.run() + unittest.mock',
  'Ruff / Black / isort',
  'FastAPI response_model conventions',
  'shared/ imported under two names (fallback import)',
];

const frontendStandards = [
  'prettier + oxlint sort(exports)',
  'shared ui/* components reused (never hand-rolled)',
  'list endpoints unwrapped via { items: [...] }',
];

const ciPractices = [
  'lint + typecheck + tests + build all green before merge',
  'pytest gate on every micro-army build-<svc>.yml',
  'web ci.yml matrix: npm lint/tsc/test/build per app',
  'smoke + visual + browser tests in CI',
];

const cdPractices = [
  'GitOps only — never edit the cluster directly',
  'per-service image build on push to main -> GHCR',
  'bump kustomize newTag in homelab-army -> ArgoCD sync',
  'admin image auto-bumps its newTag (admin-image.yml)',
  'confirm deployed image == merge SHA + Synced/Healthy',
  '>=70% test coverage on changed files (owner rule)',
];

const riskOrder: Record<string, number> = { low: 0, medium: 1, high: 2 };

const repoFilterOptions = [
  { value: 'all', label: 'All repos' },
  { value: 'micro-army', label: 'micro-army' },
  { value: 'web', label: 'web' },
] as const;

const severityFilterOptions = [
  { value: 'all', label: 'All severities' },
  { value: 'low', label: 'low' },
  { value: 'medium', label: 'medium' },
  { value: 'high', label: 'high' },
] as const;

const categoryFilterOptions = [
  { value: 'all', label: 'All categories' },
  { value: 'gap', label: 'gap' },
  { value: 'bug-risk', label: 'bug-risk' },
  { value: 'standardisation', label: 'standardisation' },
  { value: 'missing-test', label: 'missing-test' },
  { value: 'duplication', label: 'duplication' },
  { value: 'dead-code', label: 'dead-code' },
] as const;

function parseCiCd(content: string): { ci: string[]; cd: string[] } {
  const result = { ci: [], cd: [] } as { ci: string[]; cd: string[] };
  let section: 'ci' | 'cd' | null = null;

  for (const line of content.split('\n')) {
    if (line.trim() === '## Continuous Integration') section = 'ci';
    else if (line.trim() === '## Continuous Delivery') section = 'cd';
    else if (section && line.startsWith('- ')) result[section].push(line.slice(2));
  }

  return result;
}

function riskTone(risk: string): 'success' | 'warning' | 'danger' | 'neutral' {
  if (risk === 'low') return 'success';
  if (risk === 'medium') return 'warning';
  if (risk === 'high') return 'danger';
  return 'neutral';
}

export default function CodeAnalystPage() {
  const scope = usePageProfile();
  return <CodeAnalyst key={scope.profile} scope={scope} />;
}

function CodeAnalyst({ scope }: { scope: PageProfileScope }) {
  const { profile } = scope;
  const [analyses, setAnalyses] = useState<CodeAnalysis[] | null>(null);
  const [ciCd, setCiCd] = useState<{ ci: string[]; cd: string[] } | null>(null);
  const [suggestions, setSuggestions] = useState<CodeSuggestion[]>([]);
  const [error, setError] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionBusy, setSuggestionBusy] = useState<string | null>(null);
  const [suggestionNote, setSuggestionNote] = useState<string | null>(null);
  const [risk, setRisk] = useState('all');
  const [inspected, setInspected] = useState('all');
  const [sort, setSort] = useState('identifier');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showAllDetectedStandards, setShowAllDetectedStandards] = useState(false);
  const [coverage, setCoverage] = useState<CodeCoverage | null>(null);
  const [coverageError, setCoverageError] = useState(false);
  const [coverageLoading, setCoverageLoading] = useState(true);
  const [sweepRuns, setSweepRuns] = useState<CodeSweepRun[]>([]);
  const [findings, setFindings] = useState<CodeFinding[] | null>(null);
  const [findingsError, setFindingsError] = useState(false);
  const [findingBusy, setFindingBusy] = useState<string | null>(null);
  const [findingNote, setFindingNote] = useState<string | null>(null);
  const [findingActionError, setFindingActionError] = useState(false);
  const [repoFilter, setRepoFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeTab, setActiveTab] = useState<
    'analyses' | 'standards' | 'stories' | 'findings' | 'guidance'
  >('analyses');

  const load = async () => {
    setError(false);
    try {
      setAnalyses(await listCodeAnalyses(profile));
    } catch {
      setError(true);
    }
  };

  const loadSuggestions = async () => {
    setSuggestionsError(false);
    try {
      setSuggestions(await listCodeSuggestions(profile));
    } catch {
      setSuggestionsError(true);
    }
  };

  const loadCoverage = async () => {
    setCoverageError(false);
    setCoverageLoading(true);
    try {
      setCoverage(await getCodeCoverage());
    } catch {
      setCoverageError(true);
    } finally {
      setCoverageLoading(false);
    }
    try {
      setSweepRuns(await listCodeSweepRuns());
    } catch {
      setSweepRuns([]);
    }
  };

  const loadFindings = async () => {
    setFindingsError(false);
    setFindings(null);
    try {
      setFindings(await listCodeFindings({ status: 'pending' }));
    } catch {
      setFindingsError(true);
    }
  };

  useEffect(() => {
    void load();
    void loadSuggestions();
    void loadCoverage();
    void loadFindings();
    getWikiArticle('ci-cd-practices')
      .then((a) => setCiCd(parseCiCd(a.content)))
      .catch(() => setCiCd(null));
  }, [profile]);

  const filteredAnalyses = useMemo(() => {
    const result = (analyses ?? []).filter((analysis) => {
      const matchesRisk = risk === 'all' || analysis.risk === risk;
      const matchesInspected =
        inspected === 'all' ||
        (inspected === 'inspected' && analysis.code_inspected) ||
        (inspected === 'not-inspected' && !analysis.code_inspected);
      return matchesRisk && matchesInspected;
    });

    return result.sort((a, b) => {
      if (sort === 'risk') {
        return (
          (riskOrder[a.risk] ?? Number.MAX_SAFE_INTEGER) -
            (riskOrder[b.risk] ?? Number.MAX_SAFE_INTEGER) ||
          a.identifier.localeCompare(b.identifier)
        );
      }
      if (sort === 'files') {
        return (
          b.affected_files.length - a.affected_files.length ||
          a.identifier.localeCompare(b.identifier)
        );
      }
      return a.identifier.localeCompare(b.identifier);
    });
  }, [analyses, inspected, risk, sort]);

  const detectedStandards = useMemo(
    () => [...new Set((analyses ?? []).flatMap((analysis) => analysis.standards ?? []))],
    [analyses]
  );

  const filteredFindings = useMemo(
    () =>
      (findings ?? []).filter((finding) => {
        const matchesRepo = repoFilter === 'all' || finding.repo === repoFilter;
        const matchesSeverity = severityFilter === 'all' || finding.severity === severityFilter;
        const matchesCategory = categoryFilter === 'all' || finding.category === categoryFilter;
        return matchesRepo && matchesSeverity && matchesCategory;
      }),
    [findings, repoFilter, severityFilter, categoryFilter]
  );

  const approveFinding = async (id: string) => {
    setFindingBusy(id);
    setFindingActionError(false);
    setFindingNote(null);
    try {
      const result = await approveCodeFinding(id);
      setFindings((current) =>
        (current ?? []).map((finding) =>
          finding.id === id
            ? {
                ...finding,
                ...result,
                id: finding.id,
                status: result.status ?? 'approved',
                created_identifier: result.created_identifier ?? result.identifier,
              }
            : finding
        )
      );
      setFindingNote(`Created ${result.created_identifier ?? result.identifier}.`);
    } catch {
      setFindingActionError(true);
    } finally {
      setFindingBusy(null);
    }
  };

  const dismissFinding = async (id: string, reason: string) => {
    setFindingBusy(id);
    setFindingActionError(false);
    setFindingNote(null);
    try {
      const result = await dismissCodeFinding(id, reason);
      setFindings((current) =>
        (current ?? []).map((finding) =>
          finding.id === id
            ? { ...finding, ...result, id: finding.id, status: 'dismissed' }
            : finding
        )
      );
      setFindingNote('Finding dismissed and suppressed for future sweeps.');
    } catch {
      setFindingActionError(true);
    } finally {
      setFindingBusy(null);
    }
  };

  const rerun = async (identifier: string) => {
    setBusy(identifier);
    setError(false);
    try {
      await analyzeCode(identifier);
      await load();
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  };

  const runSuggestions = async () => {
    if (suggesting) return;

    setSuggesting(true);
    setSuggestionsError(false);
    setSuggestionNote(null);
    try {
      const next = await suggestCodeStories();
      setSuggestions(next);
      if (next.length === 0) setSuggestionNote('No new story suggestions found.');
    } catch {
      setSuggestionsError(true);
    } finally {
      setSuggesting(false);
    }
  };

  const acceptSuggestion = async (id: string) => {
    setSuggestionBusy(id);
    setSuggestionsError(false);
    setSuggestionNote(null);
    try {
      const result = await acceptCodeSuggestion(id);
      await loadSuggestions();
      setSuggestionNote(`Created ${result.identifier}.`);
    } catch {
      setSuggestionsError(true);
    } finally {
      setSuggestionBusy(null);
    }
  };

  const dismissSuggestion = async (id: string) => {
    setSuggestionBusy(id);
    setSuggestionsError(false);
    setSuggestionNote(null);
    try {
      await dismissCodeSuggestion(id);
      await loadSuggestions();
    } catch {
      setSuggestionsError(true);
    } finally {
      setSuggestionBusy(null);
    }
  };

  const toggleExpanded = (identifier: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(identifier)) next.delete(identifier);
      else next.add(identifier);
      return next;
    });
  };

  const inspectedCount = analyses?.filter((analysis) => analysis.code_inspected).length ?? 0;
  const notInspectedCount = (analyses?.length ?? 0) - inspectedCount;

  return (
    <div>
      <PageHeader
        title="Code Analyst (Apollo)"
        description="Apollo code-analysis findings and the standards it follows."
        actions={
          <Button onClick={() => void load()} variant="outline">
            Refresh
          </Button>
        }
      />
      <ProfileScopeNotice
        profile={profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'all-profile'}
        note={scope.error ?? scope.notice}
      />

      {analyses !== null && !error && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <p className="text-xs text-muted">Analysed</p>
              <p className="mt-1 text-2xl font-bold">{analyses.length}</p>
            </Card>
            <Card>
              <p className="text-xs text-muted">Inspected</p>
              <p className="mt-1 text-2xl font-bold text-success">{inspectedCount}</p>
            </Card>
            <Card className={notInspectedCount > 0 ? 'border-warning' : ''}>
              <p className="text-xs text-muted">Not inspected</p>
              <p
                className={`mt-1 text-2xl font-bold ${notInspectedCount > 0 ? 'text-warning' : ''}`}
              >
                {notInspectedCount}
              </p>
              {notInspectedCount > 0 && (
                <p className="mt-1 text-xs text-warning">
                  {notInspectedCount} not inspected — Apollo could not see code for these
                </p>
              )}
            </Card>
          </div>

          <div className="mt-4">
            <CodeCoveragePanel
              coverage={coverage}
              sweepRuns={sweepRuns}
              loading={coverageLoading}
              error={coverageError}
              onRetry={() => void loadCoverage()}
            />
          </div>

          <Tabs
            className="mt-4"
            options={[
              { value: 'analyses', label: 'Analyses' },
              { value: 'standards', label: 'Standards' },
              { value: 'stories', label: 'Stories' },
              { value: 'findings', label: 'Findings' },
              { value: 'guidance', label: 'Guidance' },
            ]}
            value={activeTab}
            onValueChange={setActiveTab}
            aria-label="Code Analyst sections"
            gridMobile
          />

          {activeTab === 'standards' && (
            <>
              <Card className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">Code standards</h3>
                  <Badge tone="neutral">{detectedStandards.length} detected</Badge>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-surface/40 p-3">
                    <h4 className="text-sm font-medium">
                      Backend <span className="text-muted">(Python)</span>
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-5 text-muted">
                      {backendStandards.map((standard) => (
                        <li key={standard}>{standard}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-border bg-surface/40 p-3">
                    <h4 className="text-sm font-medium">
                      Frontend <span className="text-muted">(TSX)</span>
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-5 text-muted">
                      {frontendStandards.map((standard) => (
                        <li key={standard}>{standard}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                {detectedStandards.length > 0 && (
                  <div className="mt-4 border-t border-border pt-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-sm font-medium">Detected in analyses</h4>
                      {detectedStandards.length > 6 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setShowAllDetectedStandards((current) => !current)}
                          aria-expanded={showAllDetectedStandards}
                        >
                          {showAllDetectedStandards
                            ? 'Show less'
                            : `Show all ${detectedStandards.length}`}
                        </Button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {(showAllDetectedStandards
                        ? detectedStandards
                        : detectedStandards.slice(0, 6)
                      ).map((standard) => (
                        <Badge key={standard} tone="info">
                          {standard}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
              <div className="mt-4">
                <CodeMarkersSection />
              </div>
            </>
          )}

          {activeTab === 'findings' && (
            <Card className="mt-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-semibold">Findings approval queue</h3>
                <Button
                  className="w-full sm:w-auto"
                  variant="outline"
                  disabled={findingBusy !== null}
                  onClick={() => void loadFindings()}
                >
                  Refresh findings
                </Button>
              </div>

              {findingNote && <p className="mt-3 text-sm text-muted">{findingNote}</p>}
              {findingActionError && (
                <div className="mt-3">
                  <ErrorNote onRetry={() => void loadFindings()}>
                    Could not approve or dismiss that finding. Retry to reload the queue.
                  </ErrorNote>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2">
                <Tabs
                  aria-label="Filter findings by repo"
                  options={repoFilterOptions}
                  value={repoFilter}
                  onValueChange={setRepoFilter}
                  scrollable
                />
                <Tabs
                  aria-label="Filter findings by severity"
                  options={severityFilterOptions}
                  value={severityFilter}
                  onValueChange={setSeverityFilter}
                  scrollable
                />
                <Tabs
                  aria-label="Filter findings by category"
                  options={categoryFilterOptions}
                  value={categoryFilter}
                  onValueChange={setCategoryFilter}
                  scrollable
                />
              </div>

              {findingsError ? (
                <div className="mt-4">
                  <ErrorNote onRetry={() => void loadFindings()}>
                    Could not load code findings. Use Retry to refresh.
                  </ErrorNote>
                </div>
              ) : (
                <div className="mt-4">
                  <DataTable<CodeFinding>
                    columns={[
                      {
                        key: 'finding',
                        header: 'Finding',
                        render: (finding) => (
                          <CodeFindingRow
                            finding={finding}
                            busy={findingBusy === finding.id}
                            onApprove={(id) => void approveFinding(id)}
                            onDismiss={(id, reason) => void dismissFinding(id, reason)}
                          />
                        ),
                      },
                    ]}
                    rows={filteredFindings}
                    rowKey={(finding) => finding.id}
                    loading={findings === null}
                    initialPageSize={10}
                    emptyLabel={
                      findings !== null && findings.length > 0
                        ? 'No findings match these filters.'
                        : !coverage?.last_sweep_at
                          ? 'No sweep has run yet.'
                          : 'No pending findings.'
                    }
                  />
                </div>
              )}
            </Card>
          )}

          {activeTab === 'guidance' && (
            <>
              <Card className="mt-4">
                <h3 className="font-semibold">CI/CD best practices</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <h4 className="text-sm font-medium">Continuous Integration</h4>
                    <ul className="mt-2 space-y-1 text-sm text-muted">
                      {(ciCd?.ci ?? ciPractices).map((practice) => (
                        <li key={practice}>{practice}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium">Continuous Delivery</h4>
                    <ul className="mt-2 space-y-1 text-sm text-muted">
                      {(ciCd?.cd ?? cdPractices).map((practice) => (
                        <li key={practice}>{practice}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>
              <div className="mt-4">
                <ServiceAdvisorPanel />
              </div>
            </>
          )}

          {activeTab === 'stories' && (
            <Card className="mt-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="font-semibold">Suggested stories</h3>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    className="w-full sm:w-auto"
                    disabled={suggesting}
                    onClick={() => void runSuggestions()}
                  >
                    {suggesting ? 'Suggesting…' : 'Suggest stories'}
                  </Button>
                  <Button
                    className="w-full sm:w-auto"
                    variant="outline"
                    disabled={suggestionBusy !== null}
                    onClick={() => void loadSuggestions()}
                  >
                    Refresh
                  </Button>
                </div>
              </div>

              {suggestionNote && <p className="mt-3 text-sm text-muted">{suggestionNote}</p>}
              {suggestionsError && (
                <p className="mt-3 text-sm text-danger">Could not load story suggestions.</p>
              )}

              <div className="mt-4 space-y-3">
                {suggestions.length === 0 && !suggesting ? (
                  <EmptyNote>No suggested stories yet.</EmptyNote>
                ) : (
                  suggestions.map((suggestion) => (
                    <div key={suggestion.id} className="rounded-lg border border-border p-3">
                      <p className="break-words font-semibold">{suggestion.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1">
                        <Badge tone={riskTone(suggestion.risk)}>{suggestion.risk} risk</Badge>
                        <Badge>effort {suggestion.effort}</Badge>
                        <Badge tone="info">{suggestion.affected_files.length} files</Badge>
                      </div>
                      <p className="mt-3 text-sm">{suggestion.rationale}</p>
                      <div className="mt-2 space-y-1">
                        {suggestion.affected_files.map((file) => (
                          <p key={file} className="font-mono text-xs text-muted">
                            {file}
                          </p>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Button
                          className="w-full sm:w-auto"
                          size="sm"
                          variant="outline"
                          disabled={suggestionBusy === suggestion.id}
                          onClick={() => void acceptSuggestion(suggestion.id)}
                        >
                          Accept → create story
                        </Button>
                        <Button
                          className="w-full sm:w-auto"
                          size="sm"
                          variant="outline"
                          disabled={suggestionBusy === suggestion.id}
                          onClick={() => void dismissSuggestion(suggestion.id)}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}

          {activeTab === 'analyses' && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Select
                  aria-label="Filter by risk"
                  value={risk}
                  onChange={setRisk}
                  options={[
                    { value: 'all', label: 'All risks' },
                    { value: 'low', label: 'Low risk' },
                    { value: 'medium', label: 'Medium risk' },
                    { value: 'high', label: 'High risk' },
                  ]}
                />
                <Select
                  aria-label="Filter by code inspection"
                  value={inspected}
                  onChange={setInspected}
                  options={[
                    { value: 'all', label: 'All inspection states' },
                    { value: 'inspected', label: 'Inspected' },
                    { value: 'not-inspected', label: 'Not inspected' },
                  ]}
                />
                <Select
                  aria-label="Sort analyses"
                  value={sort}
                  onChange={setSort}
                  options={[
                    { value: 'identifier', label: 'Sort: identifier' },
                    { value: 'risk', label: 'Sort: risk' },
                    { value: 'files', label: 'Sort: files' },
                  ]}
                />
              </div>

              {analyses.length === 0 ? (
                <div className="mt-4">
                  <EmptyNote>
                    No code analyses yet. Run an analysis to see Apollo&apos;s findings.
                  </EmptyNote>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {filteredAnalyses.map((analysis) => {
                    const isExpanded = expanded.has(analysis.identifier);

                    return (
                      <Card key={analysis.identifier}>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`https://linear.app/completeautomate/issue/${analysis.identifier}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-primary hover:underline"
                              >
                                {analysis.identifier}
                              </a>
                              <span className="break-words">{analysis.title}</span>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-1">
                              <Badge tone={riskTone(analysis.risk)}>{analysis.risk} risk</Badge>
                              <Badge>effort {analysis.effort}</Badge>
                              <Badge tone="info">{analysis.affected_files.length} files</Badge>
                              <Badge tone={analysis.code_inspected ? 'success' : 'warning'}>
                                {analysis.code_inspected ? 'inspected' : 'not inspected'}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex w-full gap-2 sm:w-auto">
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full sm:w-auto"
                              disabled={busy === analysis.identifier}
                              onClick={() => void rerun(analysis.identifier)}
                            >
                              {busy === analysis.identifier ? 'Analysing…' : 'Re-analyse'}
                            </Button>
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${analysis.identifier}`}
                              onClick={() => toggleExpanded(analysis.identifier)}
                              className="grid min-h-11 w-11 shrink-0 place-items-center rounded-lg border border-border hover:bg-surface-muted sm:min-h-0"
                            >
                              {isExpanded ? (
                                <ChevronDown aria-hidden className="h-4 w-4" />
                              ) : (
                                <ChevronRight aria-hidden className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 border-t border-border pt-3">
                            <p className="text-sm">{analysis.notes}</p>
                            <div className="mt-2 space-y-1">
                              {analysis.affected_files.map((file) => (
                                <p key={file} className="font-mono text-xs text-muted">
                                  {file}
                                </p>
                              ))}
                            </div>
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}

      {analyses === null && !error && <Skeleton />}
      {error && <ErrorNote>Could not load code analyses. Use Refresh to retry.</ErrorNote>}
    </div>
  );
}
