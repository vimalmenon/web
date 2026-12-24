import { useEffect, useState } from 'react';
import {
  Cloud,
  Cpu,
  Database,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Network,
  Radio,
  Send,
  Sparkles,
  TrendingUp,
  Video,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  RelatedLinks,
  Tabs,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../components/ui';
import { API_BASE, apiHeaders, freshness, getHealthProbes, getServiceHistory } from '../lib/helios';
import type { HealthProbes, ServiceHistory } from '../lib/helios';

interface ServiceInfo {
  name: string;
  god: string;
  myth: string;
  function: string;
  description: string;
  icon: LucideIcon;
  tech: string[];
}

interface ServiceHealth {
  status: 'up' | 'down' | 'error';
  latency_ms: number | null;
  error: string | null;
  checked_at: string;
  version: string;
}

const services: ServiceInfo[] = [
  {
    name: 'Angelos',
    god: 'Ἄγγελος — Messenger Deity',
    myth: 'Divine messenger who delivered news between gods and mortals.',
    function: 'Contact Form API',
    description:
      'Processes incoming messages from the Complete Automate website contact form. Validates, stores, and routes inquiries to the right team.',
    icon: Mail,
    tech: ['Python', 'FastAPI', 'DynamoDB'],
  },
  {
    name: 'Arachne',
    god: 'Ἀράχνη — Weaver turned Spider',
    myth: 'Master weaver transformed into a spider, forever weaving webs.',
    function: 'Cloudflare Tunnel Sync',
    description:
      'Syncs Cloudflare tunnel configuration, weaving a web of secure connections that expose internal services to the internet.',
    icon: Network,
    tech: ['Python', 'Cloudflare', 'k8s'],
  },
  {
    name: 'Athena',
    god: 'Ἀθηνᾶ — Goddess of Wisdom',
    myth: "Born from Zeus's head, goddess of wisdom, crafts, and strategic warfare.",
    function: 'Wiki / Knowledge Base',
    description:
      'Hosts documentation, guides, and knowledge articles — the wisdom of the Complete Automate ecosystem.',
    icon: Radio,
    tech: ['Python', 'FastAPI', 'Markdown'],
  },
  {
    name: 'Atlas',
    god: 'Ἄτλας — Titan who held up the Heavens',
    myth: 'Condemned to hold the celestial sphere on his shoulders for eternity.',
    function: 'S3 File Storage',
    description:
      'Provides file upload, serving, and management. The backbone that holds up all media assets — images, documents, and uploads.',
    icon: Cloud,
    tech: ['Python', 'FastAPI', 'S3'],
  },
  {
    name: 'Clio',
    god: 'Κλειώ — Muse of History',
    myth: 'One of the nine Muses — keeper of history and recorder of great deeds.',
    function: 'DynamoDB Persistence',
    description:
      'Database layer providing structured data persistence. Records all historical data — messages, leads, and business records.',
    icon: Database,
    tech: ['Python', 'FastAPI', 'DynamoDB'],
  },
  {
    name: 'Admin',
    god: 'Formerly Helios — Ἥλιος, Titan of the Sun',
    myth: 'Drove the sun chariot across the sky each day, illuminating all below.',
    function: 'Admin Dashboard (Frontend)',
    description:
      'The React admin UI that brings light to the entire system — dashboards, service health, bookmarks, and management panels.',
    icon: LayoutDashboard,
    tech: ['React', 'Tailwind', 'TypeScript'],
  },
  {
    name: 'Hestia',
    god: 'Ἑστία — Goddess of the Hearth',
    myth: 'Keeper of the sacred hearth fire around which all of Olympus gathered.',
    function: 'Backend API Gateway',
    description:
      'The central API gateway and service health monitor — the hearth fire that connects and coordinates all microservices.',
    icon: Cpu,
    tech: ['Python', 'FastAPI', 'k8s'],
  },
  {
    name: 'Hermes',
    god: 'Ἑρμῆς — Messenger of the Gods',
    myth: 'Swift-footed herald who carried messages between Olympus and mortals on winged sandals.',
    function: 'Telegram Messaging',
    description:
      'Sends messages to Telegram via the Bot API — the herald that delivers notifications and alerts to the team chat.',
    icon: MessageSquare,
    tech: ['Python', 'FastAPI', 'Telegram Bot API'],
  },
  {
    name: 'Iris',
    god: 'Ἶρις — Goddess of Messages & Rainbow',
    myth: 'Messenger of the gods who travelled the rainbow bridge between worlds.',
    function: 'Email Delivery',
    description:
      'Handles outbound email delivery — transactional emails, notifications, and automated correspondence.',
    icon: Send,
    tech: ['Python', 'FastAPI', 'SMTP'],
  },
  {
    name: 'Orpheus',
    god: 'Ὀρφεύς — Musician who Charmed All',
    myth: 'Legendary musician whose lyre could charm rocks, rivers, and even Hades.',
    function: 'YouTube Content Processing',
    description:
      'Downloads, processes, and manages YouTube video content — transcribing, summarizing, and cataloguing like a digital lyre.',
    icon: Video,
    tech: ['Python', 'yt-dlp', 'FFmpeg'],
  },
  {
    name: 'Pythia',
    god: 'Πυθία — Oracle of Delphi',
    myth: 'High priestess who delivered prophecies from Apollo at the Temple of Delphi.',
    function: 'AI / LLM Oracle',
    description:
      'Provides AI-powered insights, predictions, and language model responses — the oracle of the microservices ecosystem.',
    icon: Sparkles,
    tech: ['Python', 'FastAPI', 'LLM'],
  },
  {
    name: 'Sophia',
    god: 'Σοφία — Goddess of Wisdom',
    myth: 'Personification of wisdom, sprung from the mind of Zeus — counsel sought by gods and mortals alike.',
    function: 'RAG Q&A Assistant',
    description:
      'Answers natural-language questions about the architecture — retrieving from the wiki (Athena) and generating grounded, cited answers via Pythia.',
    icon: Sparkles,
    tech: ['Python', 'FastAPI', 'RAG', 'LLM'],
  },
];

/** Map a card's display name to its key in /api/v1/services/status. */
function healthKey(name: string): string | undefined {
  if (name === 'Arachne') return undefined; // CronJob — no HTTP health endpoint
  if (name === 'Admin') return 'helios'; // renamed from Helios
  return name.toLowerCase();
}

function statusDot(status: string | undefined): string {
  switch (status) {
    case 'up':
      return 'bg-success';
    case 'down':
      return 'bg-danger';
    case 'error':
      return 'bg-warning';
    default:
      return 'bg-muted';
  }
}

function formatLatency(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1) return '<1ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function shortVersion(version: string): string {
  return version.length > 7 ? version.slice(0, 7) : version;
}

export default function ServicesOverviewPage() {
  const [healthMap, setHealthMap] = useState<Record<string, ServiceHealth>>({});
  const [filter, setFilter] = useState<'all' | 'up' | 'down'>('all');
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [serviceHistory, setServiceHistory] = useState<ServiceHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [probes, setProbes] = useState<HealthProbes | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const resp = await fetch(`${API_BASE}/api/v1/services/status`, {
          headers: await apiHeaders(),
        });
        if (!resp.ok) return;
        const data = await resp.json();
        if (cancelled) return;
        const map: Record<string, ServiceHealth> = {};
        for (const s of data.services ?? []) {
          map[s.name] = {
            status: s.status,
            latency_ms: s.latency_ms ?? null,
            error: s.error ?? null,
            checked_at: s.checked_at,
            version: s.version ?? '',
          };
        }
        setHealthMap(map);
      } catch {
        // leave dots grey on failure
      }
    };
    void load();
    const interval = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const cancelled = false;
    const load = async () => {
      try {
        const data = await getHealthProbes();
        if (!cancelled) setProbes(data);
      } catch {
        /* leave null */
      }
    };
    void load();
    // Load probes once on mount (no polling) - can be refreshed manually if needed
    return () => {
      cancelled = true;
    };
  }, []);

  const healthFor = (name: string): ServiceHealth | undefined => {
    const key = healthKey(name);
    return key ? healthMap[key] : undefined;
  };

  const dotFor = (name: string): string => statusDot(healthFor(name)?.status);

  const openService = async (name: string) => {
    setSelectedService(name);
    const key = healthKey(name);
    if (!key) return; // Arachne — no HTTP health endpoint
    setHistoryLoading(true);
    setServiceHistory(null);
    try {
      setServiceHistory(await getServiceHistory(key));
    } catch {
      setServiceHistory(null);
    } finally {
      setHistoryLoading(false);
    }
  };

  const matchesFilter = (name: string): boolean => {
    const status = healthFor(name)?.status;
    if (filter === 'up') return status === 'up';
    if (filter === 'down') return status === 'down' || status === 'error';
    return true;
  };

  const visibleServices = services.filter((s) => matchesFilter(s.name));

  const downCount = services.filter((s) => {
    const status = healthFor(s.name)?.status;
    return status === 'down' || status === 'error';
  }).length;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Micro‑Army Architecture</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        All services run on the <strong className="font-semibold text-foreground">Olympus</strong>{' '}
        k3s cluster, named after the home of the Greek gods. Each service is named after a figure
        from Greek mythology whose domain mirrors its function.
      </p>
      <p className="mt-2 text-xs text-muted">
        <code className="rounded bg-surface-muted px-1.5 py-0.5">microservices</code> namespace ·
        internal DNS{' '}
        <code className="break-all rounded bg-surface-muted px-1.5 py-0.5">
          &lt;name&gt;.microservices.svc.cluster.local:8000
        </code>
      </p>
      <RelatedLinks links={[{ to: '/portfolio', label: 'Portfolio', icon: TrendingUp }]} />

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Tabs
          aria-label="Service status"
          options={[
            { value: 'all', label: 'All' },
            { value: 'up', label: 'Up' },
            {
              value: 'down',
              label: `Down${downCount > 0 ? ` (${downCount})` : ''}`,
              activeClassName: 'bg-danger text-primary-foreground',
            },
          ]}
          value={filter}
          onValueChange={setFilter}
        />
        <span className="text-xs text-muted">
          {visibleServices.length} of {services.length} services
        </span>
      </div>

      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleServices.map(({ name, god, myth, function: fn, description, icon: Icon, tech }) => (
          <li
            key={name}
            onClick={() => void openService(name)}
            className="group cursor-pointer rounded-card border border-border bg-surface p-5 transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
          >
            <div className="flex items-start gap-3">
              <Icon aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-primary" />
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 text-base font-bold leading-tight">
                  <span
                    aria-hidden
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotFor(name)}`}
                  />
                  {name}
                </h3>
                <p className="mt-0.5 text-xs text-primary">{god}</p>
              </div>
            </div>

            <p className="mt-3 text-sm font-semibold text-accent">{fn}</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
            {(() => {
              const h = healthFor(name);
              if (!h) return null;
              const f = freshness(new Date(h.checked_at).getTime());
              return (
                <p className="mt-2 text-xs text-muted">
                  <span className="font-medium capitalize">{h.status}</span>
                  {h.latency_ms !== null && <span> · {formatLatency(h.latency_ms)}</span>}
                  {h.version && (
                    <span>
                      {' '}
                      · <span className="font-mono">{shortVersion(h.version)}</span>
                    </span>
                  )}
                  <span title={new Date(h.checked_at).toLocaleString()}> · updated {f.label}</span>
                  {f.stale && <Badge tone="warning">stale</Badge>}
                  {h.error && <span className="text-danger"> · {h.error}</span>}
                </p>
              );
            })()}
            <p className="mt-3 text-xs italic text-muted">{myth}</p>

            <ul className="mt-3 flex flex-wrap gap-1.5">
              {tech.map((t) => (
                <li
                  key={t}
                  className="rounded border border-border px-1.5 py-0.5 text-[11px] text-muted"
                >
                  {t}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <section className="mt-8">
        <h3 className="text-lg font-bold">Synthetic Dependency Probes</h3>
        <p className="mt-1 text-xs text-muted">
          Hestia&apos;s scheduled dependency reachability probes (clio, pythia, athena, hermes,
          prometheus, loki).
        </p>
        {probes && probes.probes.length > 0 ? (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {probes.probes.map((p) => (
              <li key={p.name} className="rounded-card border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="break-words font-semibold">{p.name}</span>
                  {p.failure_state === 'timeout' ? (
                    <Badge tone="warning">{p.failure_state}</Badge>
                  ) : p.failure_state ? (
                    <Badge tone="danger">{p.failure_state}</Badge>
                  ) : (
                    <Badge tone="success">ok</Badge>
                  )}
                </div>
                {p.error && <p className="mt-1 break-words text-xs text-danger">{p.error}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-muted">No probe data yet.</p>
        )}
      </section>

      <Dialog
        open={Boolean(selectedService)}
        onOpenChange={(open) => {
          if (!open) setSelectedService(null);
        }}
      >
        {selectedService && (
          <DialogContent className="w-lg">
            <DialogHeader>
              <DialogTitle>{selectedService}</DialogTitle>
              <DialogDescription className="sr-only">24 hour service history</DialogDescription>
            </DialogHeader>

            {historyLoading ? (
              <p className="text-sm text-muted">Loading history…</p>
            ) : serviceHistory ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  24h up / down
                </p>
                {serviceHistory.timeline.length > 0 ? (
                  <div className="flex h-8 w-full gap-px overflow-hidden rounded">
                    {serviceHistory.timeline.map((p) => {
                      const timestamp = new Date(p.ts * 1000).toLocaleString();
                      return (
                        <Tooltip key={p.ts}>
                          <TooltipTrigger asChild>
                            <span
                              tabIndex={0}
                              aria-label={timestamp}
                              className={`flex-1 ${p.up ? 'bg-success' : 'bg-danger'}`}
                            />
                          </TooltipTrigger>
                          <TooltipContent>{timestamp}</TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-muted">
                    No timeline data — this service is not scraped by Prometheus.
                  </p>
                )}
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Restarts (24h)</dt>
                    <dd className="font-medium">{serviceHistory.restarts}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Errors (24h)</dt>
                    <dd className="font-medium">{serviceHistory.errors}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Current status</dt>
                    <dd className="font-medium capitalize">
                      {healthFor(selectedService)?.status ?? 'unknown'}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-sm text-muted">No history available.</p>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
