import { useNavigate, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { ArrowLeft, ExternalLink, Mail, Target } from 'lucide-react';
import { useHeliosData } from '../context/HeliosDataContext';
import { LEAD_STATES, formatDate, formatTime } from '../lib/helios';
import type { Lead } from '../lib/types';
import { Breadcrumb } from '../components/Breadcrumb';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  RelatedLinks,
  Skeleton,
  type Tone,
} from '../components/ui';

const stateTones: Record<string, Tone> = {
  discovery: 'info',
  contacted: 'primary',
  qualified: 'success',
  won: 'warning',
  not_interested: 'neutral',
};

function stateTone(state: string): Tone {
  return stateTones[state] ?? 'neutral';
}

function scoreTone(score: number): Tone {
  if (score >= 8) return 'success';
  if (score >= 5) return 'warning';
  return 'neutral';
}

/** A label/value pair inside a `<dl>`; renders nothing when there is no value. */
function EnrichmentField({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-foreground">{value}</dd>
    </div>
  );
}

/** Same pair, but the value is an outbound link named by its host. */
function LinkField({ label, href }: { label: string; href: string | null }) {
  if (!href) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5">
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex max-w-full items-center gap-1 text-sm text-primary hover:underline"
        >
          <span className="min-w-0 truncate">{href.replace(/^https?:\/\//, '').split('/')[0]}</span>
          <ExternalLink aria-hidden className="h-3.5 w-3.5 shrink-0" />
        </a>
      </dd>
    </div>
  );
}

function BackLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="mb-3 -ml-1 text-muted">
      <ArrowLeft aria-hidden className="h-4 w-4" />
      {children}
    </Button>
  );
}

export function LeadDetailPage() {
  const navigate = useNavigate();
  const { leadId } = useParams();
  const { leads, leadDetail, detailLoading, detailError, fetchLeadDetail, updateState } =
    useHeliosData();

  useEffect(() => {
    if (leadId) fetchLeadDetail(leadId);
  }, [fetchLeadDetail, leadId]);

  const lead: Lead | null =
    leadDetail?.id === leadId
      ? leadDetail
      : ((leads ?? []).find((l: Lead) => l.id === leadId) ?? null);
  const breadcrumbItems = [
    { label: 'Leads', href: '/leads' },
    { label: lead?.title || leadId || 'Lead' },
  ];

  if (detailLoading) {
    return (
      <div className="w-full">
        <Breadcrumb items={breadcrumbItems} />
        <BackLink onClick={() => navigate('/leads')}>Leads</BackLink>
        <h1 className="mb-3 text-xl font-bold tracking-tight">Loading lead…</h1>
        <Skeleton rows={5} />
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="w-full">
        <Breadcrumb items={breadcrumbItems} />
        <BackLink onClick={() => navigate('/leads')}>Leads</BackLink>
        {detailError ? (
          <>
            <h1 className="mb-3 text-xl font-bold tracking-tight">Could not load lead</h1>
            <ErrorNote onRetry={() => leadId && void fetchLeadDetail(leadId)}>
              Could not load lead: {detailError}
            </ErrorNote>
          </>
        ) : (
          <>
            <h1 className="mb-3 text-xl font-bold tracking-tight">Lead not found</h1>
            <EmptyNote>Lead not found. It may have been removed from the pipeline.</EmptyNote>
            <Button className="mt-3" onClick={() => navigate('/leads')}>
              Back to Pipeline
            </Button>
          </>
        )}
      </div>
    );
  }

  const techStack = lead.tech_stack ?? [];
  const recentNews = lead.recent_news ?? [];
  const history = lead.history ?? [];

  return (
    <div className="w-full">
      <Breadcrumb items={breadcrumbItems} />
      <BackLink onClick={() => navigate('/leads')}>Leads</BackLink>
      <RelatedLinks
        links={[
          { to: '/leads', label: 'Leads', icon: Target },
          { to: '/work/messages', label: 'Messages', icon: Mail },
        ]}
      />

      {/* Header */}
      <Card as="section" className="mb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-words text-xl font-bold tracking-tight">
                {lead.company || lead.title}
              </h1>
              <Badge>{lead.source}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted">
              {formatTime(lead.seen_at)} · {formatDate(lead.seen_at)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={stateTone(lead.state)}>{lead.state}</Badge>
            <Badge tone={scoreTone(lead.score)}>{`${lead.score}/10`}</Badge>
            <Badge>{lead.urgency}</Badge>
          </div>
        </div>
      </Card>

      {/* State changer */}
      <Card as="section" className="mb-3">
        <h3 className="mb-2 text-sm font-semibold">Change State</h3>
        <div className="flex flex-wrap gap-1">
          {LEAD_STATES.map((state) => {
            const active = lead.state === state;
            return (
              <Button
                key={state}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (!active) updateState(lead.id, state);
                }}
                variant="outline"
                size="sm"
                className={
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface text-muted hover:bg-surface-muted hover:text-foreground'
                }
              >
                {state}
              </Button>
            );
          })}
        </div>
      </Card>

      {/* Pain point & fit */}
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <Card as="section" className="h-full">
          <h3 className="text-sm font-semibold">Pain Point</h3>
          <p className="mt-1 break-words text-sm text-muted">{lead.pain_point}</p>
        </Card>
        <Card as="section" className="h-full">
          <h3 className="text-sm font-semibold">Fit Reason</h3>
          <p className="mt-1 break-words text-sm text-muted">{lead.fit_reason}</p>
        </Card>
      </div>

      {/* Angle */}
      {lead.angle && (
        <Card as="section" className="mb-3">
          <h3 className="text-sm font-semibold">Suggested Angle</h3>
          <p className="mt-1 break-words text-sm italic text-muted">{lead.angle}</p>
        </Card>
      )}

      {/* Enrichment */}
      <Card as="section" className="mb-3">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold">Enrichment</h3>
          <Badge tone={lead.enriched_at ? 'success' : 'neutral'}>
            {lead.enriched_at ? 'Enriched' : 'None yet'}
          </Badge>
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <LinkField label="Website" href={lead.website} />
          <LinkField label="LinkedIn" href={lead.linkedin} />
          <EnrichmentField
            label="Contact"
            value={
              lead.contact_name
                ? `${lead.contact_name}${lead.contact_email ? ` (${lead.contact_email})` : ''}`
                : null
            }
          />
          <EnrichmentField label="Funding" value={lead.funding} />
          {lead.budget_min != null && (
            <EnrichmentField
              label="Budget"
              value={`$${lead.budget_min.toLocaleString()}${lead.budget_max ? ` – $${lead.budget_max.toLocaleString()}` : ''} (${lead.budget_confidence || 'unknown'})`}
            />
          )}
          {techStack.length > 0 && (
            <div className="min-w-0 sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted">Tech Stack</dt>
              <dd className="mt-0.5 flex flex-wrap gap-1.5">
                {techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded border border-border px-1.5 py-0.5 text-xs text-muted"
                  >
                    {tech}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>

        {recentNews.length > 0 && (
          <div className="mt-3">
            <p className="text-xs uppercase tracking-wide text-muted">Recent News</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {recentNews.slice(0, 5).map((item) => (
                <li key={item} className="min-w-0 truncate text-sm text-muted">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* State history */}
      {history.length > 1 && (
        <Card as="section">
          <h3 className="mb-2 text-sm font-semibold">State History</h3>
          <ul className="space-y-1.5">
            {history.map((h) => (
              <li key={`${h.state}-${h.at}`} className="flex flex-wrap items-center gap-2">
                <Badge tone={stateTone(h.state)}>{h.state}</Badge>
                <span className="text-xs text-muted">{formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
