import { useEffect, useState } from 'react';
import { listCodeMarkers } from '../lib/helios';
import type { CodeMarkerCounts, CodeMarkerFinding, CodeMarkerScan } from '../lib/helios';
import { Badge, Button, Card, DataTable, EmptyNote, ErrorNote, Select, Skeleton } from './ui';
import type { Column, Tone } from './ui';

type Findings = Pick<CodeMarkerScan, 'items' | 'suppressions'>;
type FindingKind = 'markers' | 'suppressions';

const MARKER_TONES: Record<string, Tone> = {
  TODO: 'info',
  FIXME: 'warning',
  HACK: 'danger',
  NotImplemented: 'neutral',
};

export function markerTone(marker: string, kind: FindingKind = 'markers'): Tone {
  if (kind === 'suppressions') return 'info';
  return Object.prototype.hasOwnProperty.call(MARKER_TONES, marker)
    ? MARKER_TONES[marker]
    : 'neutral';
}

export function deriveMarkerCounts(scan: Findings): CodeMarkerCounts {
  const counts: CodeMarkerCounts = {
    real: 0,
    suppressed: 0,
    by_marker: Object.create(null),
    by_suppression: Object.create(null),
    by_repo: Object.create(null),
  };
  for (const [findings, byMarker, total] of [
    [scan.items, counts.by_marker, 'real'],
    [scan.suppressions, counts.by_suppression, 'suppressed'],
  ] as const) {
    for (const { marker, repo } of findings) {
      byMarker[marker] = (byMarker[marker] ?? 0) + 1;
      const repoCounts = (counts.by_repo[repo] ??= { real: 0, suppressed: 0 });
      repoCounts[total]++;
      counts[total]++;
    }
  }
  return counts;
}

export interface RepoMarkerGroup {
  repo: string;
  markers: CodeMarkerFinding[];
  suppressions: CodeMarkerFinding[];
}

function sortFindings(a: CodeMarkerFinding, b: CodeMarkerFinding): number {
  return a.file.localeCompare(b.file) || a.line - b.line || a.marker.localeCompare(b.marker);
}

export function groupMarkersByRepo(scan: Findings): RepoMarkerGroup[] {
  const groups = new Map<string, RepoMarkerGroup>();
  for (const [findings, kind] of [
    [scan.items, 'markers'],
    [scan.suppressions, 'suppressions'],
  ] as const) {
    for (const finding of findings) {
      const group = groups.get(finding.repo) ?? {
        repo: finding.repo,
        markers: [],
        suppressions: [],
      };
      group[kind].push(finding);
      groups.set(finding.repo, group);
    }
  }

  return [...groups.values()]
    .sort((a, b) => a.repo.localeCompare(b.repo))
    .map((group) => ({
      ...group,
      markers: [...group.markers].sort(sortFindings),
      suppressions: [...group.suppressions].sort(sortFindings),
    }));
}

export function groupFindingsByMarker(
  findings: CodeMarkerFinding[],
  markerOrder: string[]
): { marker: string; findings: CodeMarkerFinding[] }[] {
  const groups = new Map<string, CodeMarkerFinding[]>();
  for (const finding of findings) {
    const group = groups.get(finding.marker) ?? [];
    group.push(finding);
    groups.set(finding.marker, group);
  }
  const order = new Map(markerOrder.map((marker, index) => [marker, index]));
  const rank = (marker: string) => order.get(marker) ?? markerOrder.length;
  return [...groups]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([marker, group]) => ({ marker, findings: group.sort(sortFindings) }));
}

function markerGroupList(findings: CodeMarkerFinding[], kind: FindingKind, order: string[]) {
  if (findings.length === 0) {
    return (
      <EmptyNote>
        {kind === 'markers' ? 'No code markers in this repo.' : 'No suppressions in this repo.'}
      </EmptyNote>
    );
  }

  return groupFindingsByMarker(findings, order).map(({ marker, findings: group }) => (
    <div key={marker} className="mt-3 min-w-0">
      <h6 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <Badge size="md" tone={markerTone(marker, kind)}>
          {marker}
        </Badge>
        <span className="text-sm font-medium text-muted">({group.length})</span>
      </h6>
      <ul className="mt-2 space-y-2">
        {group.map((finding, index) => (
          <li
            key={`${finding.file}:${finding.line}:${index}`}
            className="min-w-0 rounded border border-border bg-surface p-3"
          >
            <span className="block min-w-0 break-all font-mono text-sm text-muted">
              {finding.file}:{finding.line}
            </span>
            <p className="mt-1 min-w-0 whitespace-pre-wrap break-words text-sm text-foreground">
              {finding.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  ));
}

interface MarkerRow extends CodeMarkerFinding {
  rowKey: string;
  kind: 'marker' | 'suppression';
}

const tableColumns: Column<MarkerRow>[] = [
  {
    key: 'marker',
    header: 'Type',
    render: (row) => (
      <Badge
        size="md"
        tone={markerTone(row.marker, row.kind === 'marker' ? 'markers' : 'suppressions')}
      >
        {row.marker}
      </Badge>
    ),
  },
  {
    key: 'repo',
    header: 'Repo',
    render: (row) => <span className="break-words">{row.repo}</span>,
  },
  {
    key: 'file',
    header: 'Location',
    render: (row) => (
      <span className="break-all font-mono text-xs text-muted">
        {row.file}:{row.line}
      </span>
    ),
  },
  {
    key: 'text',
    header: 'Snippet',
    render: (row) => <span className="break-words text-foreground">{row.text}</span>,
  },
];

export default function CodeMarkersSection() {
  const [scan, setScan] = useState<CodeMarkerScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [markerFilter, setMarkerFilter] = useState('all');
  const [repoFilter, setRepoFilter] = useState('all');

  const load = async () => {
    setLoading(true);
    try {
      setScan(await listCodeMarkers());
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const renderResults = (scan: CodeMarkerScan) => {
    const counts = scan.counts ?? deriveMarkerCounts(scan);
    const markerTypeOrder = Object.keys(counts.by_marker);
    const suppressionTypeOrder = Object.keys(counts.by_suppression);
    const markerOptions = [
      { value: 'all', label: 'All marker types' },
      ...new Set([...markerTypeOrder, ...suppressionTypeOrder]),
    ];
    const repos = new Set([
      ...Object.keys(counts.by_repo),
      ...scan.items.map(({ repo }) => repo),
      ...scan.suppressions.map(({ repo }) => repo),
    ]);
    const repoOptions = [
      { value: 'all', label: 'All repos' },
      ...[...repos].filter(Boolean).sort((a, b) => a.localeCompare(b)),
    ];
    const matchesFilters = ({ marker, repo }: CodeMarkerFinding) =>
      (markerFilter === 'all' || marker === markerFilter) &&
      (repoFilter === 'all' || repo === repoFilter);
    const filteredScan = {
      items: scan.items.filter(matchesFilters),
      suppressions: scan.suppressions.filter(matchesFilters),
    };
    const tableRows = (
      [
        [filteredScan.items, 'marker'],
        [filteredScan.suppressions, 'suppression'],
      ] as const
    )
      .flatMap(([findings, kind]) =>
        findings.map((finding, index) => ({
          ...finding,
          kind,
          rowKey: `${kind}:${finding.repo}:${finding.file}:${finding.line}:${finding.marker}:${index}`,
        }))
      )
      .sort((a, b) => a.repo.localeCompare(b.repo) || sortFindings(a, b));

    return (
      <div className="space-y-4">
        <div
          role="group"
          aria-label="Marker scan totals"
          className="flex flex-wrap items-center gap-2 text-sm"
        >
          <Badge size="md" tone="warning">
            {counts.real} real
          </Badge>
          <span aria-hidden className="text-muted">
            ·
          </span>
          <Badge size="md" tone="info">
            {counts.suppressed} suppressed
          </Badge>
        </div>
        <div role="group" aria-label="Counts by marker" className="flex flex-wrap gap-2">
          {Object.entries(counts.by_marker).map(([marker, count]) => (
            <Badge key={`marker-${marker}`} size="md" tone={markerTone(marker)}>
              {marker}: {count}
            </Badge>
          ))}
          {Object.entries(counts.by_suppression).map(([marker, count]) => (
            <Badge
              key={`suppression-${marker}`}
              size="md"
              tone={markerTone(marker, 'suppressions')}
            >
              {marker}: {count}
            </Badge>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-muted">
            Marker type
            <Select
              aria-label="Filter by marker type"
              value={markerFilter}
              onChange={setMarkerFilter}
              options={markerOptions}
              className="w-full sm:w-auto"
            />
          </label>
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-muted">
            Repo
            <Select
              aria-label="Filter by repo"
              value={repoFilter}
              onChange={setRepoFilter}
              options={repoOptions}
              className="w-full sm:w-auto"
            />
          </label>
          {(markerFilter !== 'all' || repoFilter !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setMarkerFilter('all');
                setRepoFilter('all');
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
        {tableRows.length === 0 ? (
          <EmptyNote>No findings match the selected filters.</EmptyNote>
        ) : (
          <>
            <div data-testid="code-markers-cards" className="space-y-4 md:hidden">
              {groupMarkersByRepo(filteredScan).map((group) => (
                <Card key={group.repo} className="min-w-0">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h4 className="min-w-0 break-words text-base font-semibold text-foreground">
                      {group.repo}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      <Badge size="md" tone="warning">
                        {group.markers.length} real
                      </Badge>
                      <Badge size="md" tone="info">
                        {group.suppressions.length} suppressed
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm font-semibold">Code markers</h5>
                        <Badge size="md" tone="warning">
                          {group.markers.length} real
                        </Badge>
                      </div>
                      {markerGroupList(group.markers, 'markers', markerTypeOrder)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h5 className="text-sm font-semibold">Suppressions</h5>
                        <Badge size="md" tone="info">
                          {group.suppressions.length} suppressed
                        </Badge>
                      </div>
                      {markerGroupList(group.suppressions, 'suppressions', suppressionTypeOrder)}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
            <div data-testid="code-markers-table" className="hidden min-w-0 md:block">
              <DataTable<MarkerRow>
                columns={tableColumns}
                rows={tableRows}
                rowKey={(row) => row.rowKey}
                initialPageSize={10}
                pageSizeOptions={[10, 20, 50]}
              />
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <Card as="section">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 id="code-markers-heading" className="text-lg font-semibold sm:text-xl">
            Code markers &amp; suppressions
          </h3>
          <p className="mt-1 text-sm text-muted">
            TODO/FIXME/HACK markers and lint/type suppressions detected across micro-army and web.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          aria-label="Refresh code markers"
          onClick={() => void load()}
        >
          Refresh
        </Button>
      </div>
      <div className="mt-4">
        {scan === null && loading ? (
          <Skeleton rows={4} />
        ) : error ? (
          <ErrorNote onRetry={() => void load()}>Could not load code markers.</ErrorNote>
        ) : scan === null ? null : scan.items.length === 0 && scan.suppressions.length === 0 ? (
          <EmptyNote>No code markers or suppressions found.</EmptyNote>
        ) : (
          renderResults(scan)
        )}
      </div>
    </Card>
  );
}
