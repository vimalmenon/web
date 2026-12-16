import { useEffect, useState } from 'react';
import { listCodeMarkers, type CodeMarkerFinding, type CodeMarkerScan } from '../lib/helios';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

export interface RepoMarkerGroup {
  repo: string;
  markers: CodeMarkerFinding[];
  suppressions: CodeMarkerFinding[];
}

function sortFindings(a: CodeMarkerFinding, b: CodeMarkerFinding): number {
  return a.file.localeCompare(b.file) || a.line - b.line || a.marker.localeCompare(b.marker);
}

export function groupMarkersByRepo(scan: CodeMarkerScan): RepoMarkerGroup[] {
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

function markerTone(marker: string): 'warning' | 'danger' | 'neutral' {
  if (marker === 'TODO' || marker === 'HACK') return 'warning';
  if (marker === 'FIXME' || marker === 'NotImplemented') return 'danger';
  return 'neutral';
}

function findingList(findings: CodeMarkerFinding[], kind: 'markers' | 'suppressions') {
  if (findings.length === 0) {
    return (
      <EmptyNote>
        {kind === 'markers' ? 'No code markers in this repo.' : 'No suppressions in this repo.'}
      </EmptyNote>
    );
  }

  return (
    <ul className="mt-2 space-y-2">
      {findings.map((finding, index) => (
        <li
          key={`${finding.file}:${finding.line}:${finding.marker}:${index}`}
          className="min-w-0 rounded border border-border bg-surface p-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge size="md" tone={kind === 'markers' ? markerTone(finding.marker) : 'info'}>
              {finding.marker}
            </Badge>
            <span className="min-w-0 break-all font-mono text-sm text-muted">
              {finding.file}:{finding.line}
            </span>
          </div>
          <p className="mt-1 min-w-0 whitespace-pre-wrap break-words text-sm text-foreground">
            {finding.text}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function CodeMarkersSection() {
  const [scan, setScan] = useState<CodeMarkerScan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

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

  return (
    <Card as="section">
      <h3 id="code-markers-heading" className="text-lg font-semibold sm:text-xl">
        Code markers &amp; suppressions
      </h3>
      <p className="mt-1 text-sm text-muted">
        TODO/FIXME/HACK markers and lint/type suppressions detected across micro-army and web.
      </p>
      <div className="mt-4">
        {scan === null && loading ? (
          <Skeleton rows={4} />
        ) : scan === null && error ? (
          <ErrorNote onRetry={() => void load()}>Could not load code markers.</ErrorNote>
        ) : scan === null ? null : scan.items.length === 0 && scan.suppressions.length === 0 ? (
          <EmptyNote>No code markers or suppressions found.</EmptyNote>
        ) : (
          <div className="space-y-4">
            {groupMarkersByRepo(scan).map((group) => (
              <Card key={group.repo} className="min-w-0">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h4 className="min-w-0 break-words text-base font-semibold text-foreground">
                    {group.repo}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    <Badge size="md" tone="warning">
                      {group.markers.length} marker{group.markers.length === 1 ? '' : 's'}
                    </Badge>
                    <Badge size="md" tone="info">
                      {group.suppressions.length} suppression
                      {group.suppressions.length === 1 ? '' : 's'}
                    </Badge>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="text-sm font-semibold">Code markers</h5>
                      <Badge size="md" tone="warning">
                        {group.markers.length} marker{group.markers.length === 1 ? '' : 's'}
                      </Badge>
                    </div>
                    {findingList(group.markers, 'markers')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h5 className="text-sm font-semibold">Suppressions</h5>
                      <Badge size="md" tone="info">
                        {group.suppressions.length} suppression
                        {group.suppressions.length === 1 ? '' : 's'}
                      </Badge>
                    </div>
                    {findingList(group.suppressions, 'suppressions')}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
