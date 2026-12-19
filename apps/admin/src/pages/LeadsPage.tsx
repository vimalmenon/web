import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, RefreshCw } from 'lucide-react';
import { useHeliosData } from '../context/HeliosDataContext';
import { formatTime, LEAD_SOURCES, sourceIcon } from '../lib/helios';
import type { Lead } from '../lib/types';
import {
  Badge,
  Button,
  EmptyNote,
  PageHeader,
  RelatedLinks,
  Select,
  type Tone,
} from '../components/ui';
import DataTable, { type Column } from '../components/ui/DataTable';

/** Score reads the same way the old outlined Chip did: hot, warm, cold. */
function scoreTone(score: number): Tone {
  if (score >= 8) return 'success';
  if (score >= 5) return 'warning';
  return 'neutral';
}

const stateTones: Record<string, Tone> = {
  discovery: 'info',
  contacted: 'primary',
  qualified: 'success',
  won: 'warning',
  not_interested: 'neutral',
};

function ScoreBadge({ score }: { score: number }) {
  return <Badge tone={scoreTone(score)}>{`${score}/10`}</Badge>;
}

function StateBadge({ state }: { state: string }) {
  return <Badge tone={stateTones[state] ?? 'neutral'}>{state}</Badge>;
}

interface LeadRow {
  id: string;
  source: string;
  company: string;
  score: number;
  state: string;
  urgency: string;
  pain_point: string;
  seen_at: string;
}

export function LeadsPage() {
  const navigate = useNavigate();
  const { leads, leadLoading, leadError, fetchLeads } = useHeliosData();
  const [source, setSource] = useState('');

  const rows: LeadRow[] = (leads ?? []).map((l: Lead) => ({
    id: l.id,
    source: l.source,
    company: l.company || l.title,
    score: l.score,
    state: l.state,
    urgency: l.urgency,
    pain_point: l.pain_point,
    seen_at: l.seen_at,
  }));

  const sourceOptions = useMemo(() => {
    const knownSources = new Set<string>(LEAD_SOURCES);
    const additionalSources = [
      ...new Set(rows.map((row) => row.source).filter((value) => !knownSources.has(value))),
    ].sort();

    return [
      { value: '', label: 'All sources' },
      ...LEAD_SOURCES.map((value) => ({
        value,
        label: `${sourceIcon(value)} ${value}`,
      })),
      ...additionalSources.map((value) => ({
        value,
        label: `${sourceIcon(value)} ${value}`,
      })),
    ];
  }, [rows]);

  const filteredRows = source ? rows.filter((row) => row.source === source) : rows;

  const columns: Column<LeadRow>[] = [
    {
      key: 'source',
      header: 'Source',
      className: 'w-28',
      render: (row) => (
        <span className="text-muted">
          {sourceIcon(row.source)} {row.source}
        </span>
      ),
    },
    {
      key: 'company',
      header: 'Company',
      render: (row) => <span className="block max-w-full truncate font-medium">{row.company}</span>,
    },
    {
      key: 'score',
      header: 'Score',
      className: 'w-24',
      render: (row) => <ScoreBadge score={row.score} />,
    },
    {
      key: 'state',
      header: 'State',
      className: 'w-36',
      render: (row) => <StateBadge state={row.state} />,
    },
    {
      key: 'urgency',
      header: 'Urgency',
      className: 'w-28',
      render: (row) => <Badge>{row.urgency}</Badge>,
    },
    {
      key: 'pain_point',
      header: 'Pain Point',
      render: (row) => <span className="block max-w-full truncate">{row.pain_point}</span>,
    },
    {
      key: 'seen_at',
      header: 'Seen',
      className: 'w-28',
      render: (row) => <span className="text-xs text-muted">{formatTime(row.seen_at)}</span>,
    },
  ];

  return (
    <div className="min-w-0 w-full max-w-full">
      <PageHeader
        title="Pipeline"
        description="Every signal the scouts have picked up, newest first."
        actions={
          <Button variant="outline" size="sm" onClick={fetchLeads}>
            <RefreshCw aria-hidden className="h-4 w-4" />
            Refresh
          </Button>
        }
      />
      <RelatedLinks links={[{ to: '/messages', label: 'Messages', icon: Mail }]} />

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted sm:min-w-40">
          Source
          <Select
            aria-label="Source"
            value={source}
            onChange={setSource}
            options={sourceOptions}
            className="min-h-11 w-full sm:w-auto"
          />
        </label>
      </div>

      {source && filteredRows.length === 0 ? (
        <EmptyNote>No {source} leads yet.</EmptyNote>
      ) : (
        <DataTable
          columns={columns}
          rows={filteredRows}
          rowKey={(row) => row.id}
          loading={leadLoading}
          error={leadError}
          onRetry={() => void fetchLeads()}
          emptyLabel="No leads in the pipeline yet."
          onRowClick={(row) => navigate(`/leads/${row.id}`)}
          initialPageSize={20}
          pageSizeOptions={[10, 20, 50]}
        />
      )}
    </div>
  );
}
