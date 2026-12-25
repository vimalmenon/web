import type { CodeMarkerCounts, CodeMarkerFinding, CodeMarkerScan } from '../lib/helios';
import { Badge, EmptyNote } from './ui';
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

export function sortFindings(a: CodeMarkerFinding, b: CodeMarkerFinding): number {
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

export function markerGroupList(findings: CodeMarkerFinding[], kind: FindingKind, order: string[]) {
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

export interface MarkerRow extends CodeMarkerFinding {
  rowKey: string;
  kind: 'marker' | 'suppression';
}

export const tableColumns: Column<MarkerRow>[] = [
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
