import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Bookmark,
  Braces,
  ChevronDown,
  Cloud,
  FileText,
  Flame,
  Globe,
  KeyRound,
  LayoutDashboard,
  ListTodo,
  Lock,
  Mail,
  MemoryStick,
  Monitor,
  MousePointerClick,
  Network,
  Newspaper,
  PlayCircle,
  Presentation,
  RefreshCw,
  Router,
  Server,
  Shield,
  Target,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { LeadStageCounts } from '../components/LeadStageCounts';
import {
  Badge,
  Button,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  KpiStrip,
  PageHeader,
  ReadinessIndicator,
  Skeleton,
  StoryRow,
  StorySpecs,
  Tabs,
  type KpiItem,
} from '../components/ui';
import { useSelfHealth } from '../hooks/useSelfHealth';
import { DEFAULT_REFRESH_INTERVAL_MS, useAutoRefresh } from '../hooks/useAutoRefresh';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import {
  apiHeaders,
  freshness,
  generateDigest,
  getInProgress,
  getLatestDigest,
  getStorySpecs,
} from '../lib/helios';
import {
  derivePrerequisiteState,
  prerequisiteReason,
  usePrerequisiteReadiness,
} from '../lib/prerequisiteReadiness';
import type {
  BacklogItem,
  Digest,
  SelfHealthMetric,
  StorySpecs as StorySpecsData,
} from '../lib/helios';
import { useStoryFeatures } from '../lib/storyFeatures';

interface AppLink {
  name: string;
  url: string;
  description: string;
  icon: LucideIcon;
  category: string;
  tags?: string[];
  internal?: boolean;
}

const apps: AppLink[] = [
  {
    name: 'Admin Dashboard',
    url: 'https://admin.completeautomate.com',
    description: 'Helios admin panel — messages, leads, services',
    icon: LayoutDashboard,
    category: 'Core',
    tags: ['MUI'],
  },
  {
    name: 'Messages API',
    url: 'https://messages.completeautomate.com',
    description: 'Angelos — customer email / message processing endpoint',
    icon: Mail,
    category: 'Core',
    tags: ['API'],
  },
  {
    name: 'ArgoCD',
    url: 'https://argocd.completeautomate.com',
    description: 'GitOps deployment — sync & manage all k8s apps',
    icon: Cloud,
    category: 'Infra',
    tags: ['GitOps'],
  },
  {
    name: 'Hestia API',
    url: 'https://hestia.completeautomate.com/docs',
    description: 'Backend API (FastAPI) — service health & data endpoints',
    icon: Braces,
    category: 'Core',
    tags: ['Swagger', 'FastAPI'],
  },
  {
    name: 'Wiki',
    url: 'https://wiki.completeautomate.com',
    description: 'Athena — documentation & knowledge base',
    icon: BookOpen,
    category: 'Core',
    tags: ['Docs'],
  },
  {
    name: 'Linear',
    url: 'https://linear.app',
    description: 'Issue tracking & project management',
    icon: Target,
    category: 'Tools',
    tags: ['Project Mgmt'],
  },
  {
    name: 'Complete Automate',
    url: 'https://completeautomate.com',
    description: 'Company website — marketing, services & info',
    icon: Globe,
    category: 'Core',
    tags: ['Website'],
  },
  {
    name: 'Ops (Semaphore)',
    url: 'https://ops.completeautomate.com',
    description: 'Ansible automation — run playbooks & manage infra',
    icon: PlayCircle,
    category: 'Infra',
    tags: ['Ansible'],
  },
  {
    name: 'Status',
    url: 'https://status.completeautomate.com',
    description: 'Uptime Kuma — real-time service health monitoring',
    icon: Activity,
    category: 'Infra',
    tags: ['Monitoring'],
  },
  {
    name: 'Grafana',
    url: 'https://grafana.completeautomate.com',
    description: 'Dashboards & metrics — cluster observability & alerts',
    icon: BarChart3,
    category: 'Infra',
    tags: ['Monitoring'],
  },
  {
    name: 'Vault',
    url: 'https://vault.completeautomate.com',
    description: 'Vaultwarden — password & credential management',
    icon: Lock,
    category: 'Infra',
    tags: ['Security'],
  },
  {
    name: 'n8n',
    url: 'https://n8n.completeautomate.com',
    description: 'Workflow automation — connect APIs & automate tasks',
    icon: Network,
    category: 'Automation',
    tags: ['Workflows'],
  },
  {
    name: 'Bookmarks',
    url: 'https://bookmarks.completeautomate.com',
    description: 'Linkwarden — self-hosted bookmark & read-later manager',
    icon: Bookmark,
    category: 'Other',
    tags: ['Bookmarks'],
  },
  {
    name: 'NetAlertX',
    url: 'https://netalertx.completeautomate.com',
    description: 'Network monitoring — device discovery & alerts',
    icon: Router,
    category: 'Infra',
    tags: ['Network'],
  },
  {
    name: 'Slides',
    url: 'https://slides.completeautomate.com',
    description: 'Presentation slides & content displays',
    icon: Presentation,
    category: 'Other',
    tags: ['Presentations'],
  },
  {
    name: 'Auth (Authelia)',
    url: 'https://auth.completeautomate.com',
    description: 'SSO & authentication gateway for all services',
    icon: Shield,
    category: 'Infra',
    tags: ['SSO'],
  },
  {
    name: 'Documents (Paperless)',
    url: 'https://documents.completeautomate.com',
    description: 'Document management & OCR archive',
    icon: FileText,
    category: 'Other',
    tags: ['Docs'],
  },
  {
    name: 'Secrets (Infisical)',
    url: 'https://secrets.completeautomate.com',
    description: 'Secret management — syncs to k8s & services',
    icon: KeyRound,
    category: 'Infra',
    tags: ['Security'],
  },
  {
    name: 'Prometheus',
    url: 'https://prometheus.completeautomate.com',
    description: 'Metrics & time-series collection',
    icon: Flame,
    category: 'Infra',
    tags: ['Monitoring'],
  },
  {
    name: 'Pi-hole',
    url: 'http://pihole.homelab.local/admin',
    description: 'DNS ad-blocking & network-wide blocker (LAN only)',
    icon: Server,
    category: 'Infra',
    tags: ['DNS', 'LAN'],
    internal: true,
  },
  {
    name: 'YouTube',
    url: 'http://youtube.homelab.local',
    description: 'Orpheus — YouTube content processing (LAN only)',
    icon: MousePointerClick,
    category: 'Other',
    tags: ['Media', 'LAN'],
    internal: true,
  },
];

/** Category headings keep their own accent colour, mapped from the old MUI palette keys. */
const categoryColors: Record<string, string> = {
  Core: 'text-primary',
  Infra: 'text-warning',
  Automation: 'text-success',
  Tools: 'text-accent',
  Other: 'text-muted',
};

interface NodeInfo {
  name: string;
  cpu: string;
  cpu_total_m: number;
  cpu_used_m: number;
  cpu_percent: number;
  memory: string;
  memory_used: string;
  memory_total_bytes: number;
  memory_used_bytes: number;
  memory_percent: number;
  storage: string;
  source?: string;
  ready: boolean;
}

const NODE_API = 'https://hestia.completeautomate.com/api/v1/cluster/nodes';

/** Bar colour follows the old LinearProgress thresholds: >80 error, >60 warning, else primary. */
function barTone(percent: number) {
  return percent > 80 ? 'bg-danger' : percent > 60 ? 'bg-warning' : 'bg-primary';
}

function Meter({ label, percent, detail }: { label: string; percent: number; detail: string }) {
  const value = Math.min(percent ?? 0, 100);
  return (
    <div>
      <p className="mb-0.5 text-[11px] text-muted">{label}</p>
      <p className="text-xs font-semibold">{percent}%</p>
      <p className="text-[10px] text-muted">{detail}</p>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1 h-1 w-full overflow-hidden rounded-full bg-surface-muted"
      >
        <div className={`h-full rounded-full ${barTone(percent)}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function NodeInfoBar() {
  const [nodes, setNodes] = useState<NodeInfo[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(NODE_API, { headers: await apiHeaders() });
        const d = await resp.json();
        setNodes(d.nodes || []);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const nodeList = nodes ?? [];

  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 text-base font-semibold text-primary">
        <MemoryStick aria-hidden className="h-4 w-4" />
        Cluster Nodes
      </h3>

      {error ? (
        <ErrorNote>Could not load cluster nodes.</ErrorNote>
      ) : loading ? (
        <Skeleton rows={2} />
      ) : nodeList.length === 0 ? (
        <EmptyNote>No cluster nodes reported.</EmptyNote>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {nodeList.map((node) => (
            <li key={node.name} className="rounded-card border border-border bg-surface p-4">
              <div className="mb-1.5 flex items-center gap-2">
                {node.source === 'hermes' ? (
                  <Monitor aria-hidden className="h-5 w-5 shrink-0 text-accent" />
                ) : (
                  <Router aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                )}
                <h4 className="min-w-0 flex-1 truncate text-sm font-semibold">{node.name}</h4>
                <Badge tone={node.ready ? 'success' : 'danger'}>
                  <span
                    aria-hidden
                    className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${
                      node.ready ? 'bg-success' : 'bg-danger'
                    }`}
                  />
                  {node.ready ? 'Ready' : 'Not Ready'}
                </Badge>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Meter
                  label="CPU"
                  percent={node.cpu_percent}
                  detail={`${node.cpu_used_m}m / ${node.cpu}`}
                />
                <Meter
                  label="Memory"
                  percent={node.memory_percent}
                  detail={`${node.memory_used} / ${node.memory}`}
                />
                <div>
                  <p className="mb-0.5 text-[11px] text-muted">Storage</p>
                  <p className="text-xs font-semibold">{node.storage}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DailyDigestCard() {
  const [digest, setDigest] = useState<Digest | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setDigest(await getLatestDigest());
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

  const generate = async () => {
    setGenerating(true);
    try {
      await generateDigest();
      await load();
    } catch {
      setError(true);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section>
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold text-primary">
          <Newspaper aria-hidden className="h-4 w-4" />
          Daily Digest
        </h3>
        <button
          type="button"
          onClick={() => void generate()}
          disabled={generating}
          className="min-h-11 w-full rounded border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-muted disabled:opacity-50 sm:min-h-0 sm:w-auto"
        >
          {generating ? 'Generating…' : 'Generate now'}
        </button>
      </div>

      {error ? (
        <ErrorNote>Could not load the daily digest.</ErrorNote>
      ) : loading ? (
        <Skeleton rows={3} />
      ) : !digest ? (
        <EmptyNote>No digest yet — generate one for the morning summary.</EmptyNote>
      ) : (
        <div className="rounded-card border border-border bg-surface p-4">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {digest.digest}
          </p>
          {digest.created_at && (
            <p className="mt-2 text-xs text-muted">
              {new Date(digest.created_at).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${Math.floor(seconds)}s`;
  const minutes = Math.floor(seconds / 60);
  if (seconds < 3600) return `${minutes}m`;
  const hours = Math.floor(seconds / 3600);
  if (seconds < 86400) return `${hours}h ${minutes % 60}m`;
  const days = Math.floor(seconds / 86400);
  return `${days}d ${hours % 24}h`;
}

function formatLatency(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1) return '<1ms';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

type ServiceHealth = 'healthy' | 'warning' | 'critical';

function deriveServiceHealth(metrics: SelfHealthMetric[]): ServiceHealth {
  if (metrics.some((m) => m.status === 'critical')) return 'critical';
  if (metrics.some((m) => m.status === 'warning')) return 'warning';
  return 'healthy';
}

function serviceHealthTone(status: ServiceHealth): 'success' | 'warning' | 'danger' {
  return status === 'healthy' ? 'success' : status === 'warning' ? 'warning' : 'danger';
}

function SelfHealthBar() {
  const { health, loading, error } = useSelfHealth();
  const fresh = health ? freshness(new Date(health.checked_at).getTime()) : null;
  const upCount = health?.dependencies.filter((d) => d.status === 'up').length ?? 0;
  const total = health?.dependencies.length ?? 0;
  const degradedCount = total - upCount;
  const serviceHealth: ServiceHealth = health ? deriveServiceHealth(health.metrics) : 'healthy';
  const depsHealthy = degradedCount === 0;
  const kpis: KpiItem[] = health
    ? [
        {
          label: 'Service',
          value: serviceHealth.charAt(0).toUpperCase() + serviceHealth.slice(1),
          tone: serviceHealthTone(serviceHealth),
          to: '/metrics',
        },
        { label: 'Uptime', value: formatUptime(health.uptime_seconds), to: '/metrics' },
        { label: 'Memory', value: `${health.memory_rss_mb} MB`, to: '/metrics' },
        {
          label: 'Dependencies',
          value: `${upCount}/${total} up`,
          tone: depsHealthy ? 'success' : 'danger',
          to: '/metrics',
        },
      ]
    : [];

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-primary">
          <Activity aria-hidden className="h-4 w-4" />
          Self-Monitoring
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={serviceHealthTone(serviceHealth)}>Service {serviceHealth}</Badge>
          <Badge tone={depsHealthy ? 'success' : 'danger'}>
            {depsHealthy ? 'Dependencies OK' : `Dependencies ${upCount}/${total}`}
          </Badge>
        </div>
      </div>

      {loading ? (
        <Skeleton rows={2} />
      ) : error ? (
        <ErrorNote>Could not load self-monitoring health.</ErrorNote>
      ) : health ? (
        <div className="rounded-card border border-border bg-surface p-4">
          <KpiStrip items={kpis} />
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span className="font-mono">{health.version}</span>
            <span>· updated {fresh?.label}</span>
            {fresh?.stale && <Badge tone="warning">stale</Badge>}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {health.dependencies.map((dependency) => (
              <span
                key={dependency.name}
                className={`inline-flex items-center gap-1.5 break-words rounded-full border px-2 py-1 text-xs ${
                  dependency.status === 'up'
                    ? 'border-border text-muted'
                    : 'border-danger/40 bg-danger/5 text-danger'
                }`}
              >
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full ${
                    dependency.status === 'up'
                      ? 'bg-success'
                      : dependency.status === 'down'
                        ? 'bg-danger'
                        : dependency.status === 'error'
                          ? 'bg-warning'
                          : 'bg-muted'
                  }`}
                />
                {dependency.name} ·{' '}
                {dependency.status === 'up'
                  ? formatLatency(dependency.latency_ms)
                  : dependency.status}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ActiveWorkDetails({
  identifier,
  item,
  loadingBacklog,
}: {
  identifier: string;
  item?: BacklogItem;
  loadingBacklog: boolean;
}) {
  const [specs, setSpecs] = useState<StorySpecsData | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setSpecs(null);
    setError(false);
    void getStorySpecs(identifier)
      .then((result) => {
        if (!cancelled) setSpecs(result);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [identifier, attempt]);

  return (
    <div className="mt-3 space-y-3 border-t border-border pt-3">
      <div className="rounded-card border border-border bg-surface-muted/20 p-3 sm:p-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
          Description
        </p>
        {item ? (
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
            {item.description || 'No description.'}
          </p>
        ) : loadingBacklog ? (
          <p className="text-sm text-muted">Loading story details…</p>
        ) : (
          <p className="text-sm text-muted">Story details are unavailable in the backlog data.</p>
        )}
      </div>
      {error ? (
        <ErrorNote onRetry={() => setAttempt((value) => value + 1)}>
          Could not load story specs.
        </ErrorNote>
      ) : specs ? (
        <StorySpecs
          identifier={identifier}
          values={{
            ...specs,
            blocked_by: specs.blocked_by ?? [],
            test_evidence: specs.test_evidence ?? [],
          }}
          readOnly
        />
      ) : (
        <Skeleton rows={2} />
      )}
      <Link to="/stories/backlog" className="text-sm font-medium text-primary underline">
        View in backlog
      </Link>
    </div>
  );
}

function ActiveWorkCard() {
  const { backlog, error: backlogError, loadingBacklog, refreshBacklog } = useProductOwnerData();
  const { featureFor, error: featureError } = useStoryFeatures();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const { data, loading, refreshing, error, refresh } = useAutoRefresh(
    async () => getInProgress(),
    { intervalMs: DEFAULT_REFRESH_INTERVAL_MS }
  );
  const previousStoryIds = useRef<Set<string> | null>(null);
  const { map: readinessMap } = usePrerequisiteReadiness();

  useEffect(() => {
    void refreshBacklog();
  }, [refreshBacklog]);

  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.items.map((item) => item.identifier));
    const previousIds = previousStoryIds.current;
    if (previousIds && [...ids].some((id) => !previousIds.has(id))) {
      void refreshBacklog();
    }
    previousStoryIds.current = ids;
  }, [data, refreshBacklog]);

  const stories = data?.items ?? [];
  const stale = data?.stale ?? false;
  const backlogById = new Map(backlog.map((item) => [item.identifier, item]));

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex min-w-0 items-center gap-2 break-words text-base font-semibold text-primary">
          <ListTodo aria-hidden className="h-4 w-4 shrink-0" />
          Active Work
          {stale && !loading && !error && stories.length > 0 && (
            <Badge tone="warning" aria-label="Active work data is stale">
              stale
            </Badge>
          )}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/stories/backlog"
            className="inline-flex min-h-11 items-center rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted sm:min-h-0"
          >
            View backlog
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11 min-w-11 shrink-0"
            aria-label="Refresh Active Work"
            title="Refresh Active Work"
            onClick={() => void refresh()}
            disabled={refreshing}
            aria-busy={refreshing}
          >
            <RefreshCw
              aria-hidden
              className={refreshing ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {loading && data === null ? (
        <Skeleton rows={3} />
      ) : error && data === null ? (
        <ErrorNote onRetry={() => void refresh()}>Could not load active work.</ErrorNote>
      ) : stories.length === 0 ? (
        <>
          {error && data !== null && (
            <p role="status" className="mb-2 text-sm text-muted">
              Could not refresh — showing last known data.
            </p>
          )}
          <EmptyNote>Nothing in progress right now.</EmptyNote>
        </>
      ) : (
        <>
          {error && data !== null && (
            <p role="status" className="mb-2 text-sm text-muted">
              Could not refresh — showing last known data.
            </p>
          )}
          {backlogError && (
            <ErrorNote onRetry={() => void refreshBacklog()}>
              Backlog data may be out of date. Some story details may be unavailable.
            </ErrorNote>
          )}
          {featureError && <ErrorNote>Could not load story categories.</ErrorNote>}
          <ul className="space-y-1">
            {stories.map((item) => {
              const backlogItem = backlogById.get(item.identifier);
              const expanded = expandedId === item.identifier;
              const url = item.url ?? backlogItem?.url;
              const readiness = readinessMap.get(item.identifier);
              return (
                <li
                  key={item.identifier}
                  className="rounded border border-border bg-surface px-3 py-2"
                >
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedId(expanded ? null : item.identifier)}
                    className="flex w-full items-start gap-2 text-left"
                  >
                    <StoryRow
                      identifier={item.identifier}
                      title={item.title}
                      description={backlogItem?.description}
                      state={item.state}
                      priority={item.priority}
                      epic={item.parent}
                      agent={item.agent}
                      labels={backlogItem?.labels}
                      category={featureFor(item.identifier)}
                      createdAt={item.created_at ?? backlogItem?.created_at}
                      startedAt={item.started_at ?? backlogItem?.started_at}
                    />
                    <ChevronDown
                      aria-hidden
                      className={`mt-1 h-4 w-4 shrink-0 text-muted ${expanded ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <ReadinessIndicator
                    state={derivePrerequisiteState(readiness)}
                    reason={prerequisiteReason(readiness)}
                  />
                  {url && (
                    <div className="mt-2 flex justify-end">
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-primary/10 px-2 py-1 text-center text-[11px] font-medium text-primary hover:bg-primary/15"
                      >
                        Open
                      </a>
                    </div>
                  )}
                  {expanded && (
                    <ActiveWorkDetails
                      identifier={item.identifier}
                      item={backlogItem}
                      loadingBacklog={loadingBacklog}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export function DashboardPage() {
  const categories = [...new Set(apps.map((a) => a.category))];
  const [bookmarkSearch, setBookmarkSearch] = useState('');
  const [bookmarkCategory, setBookmarkCategory] = useState('All');
  const query = bookmarkSearch.trim().toLowerCase();
  const visibleCategories =
    bookmarkCategory === 'All' ? categories : categories.filter((c) => c === bookmarkCategory);
  const visibleApps = (items: AppLink[]) =>
    items.filter((item) =>
      [item.name, item.description, item.category, ...(item.tags ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]">
        <SelfHealthBar />
        <DailyDigestCard />
      </div>
      <ActiveWorkCard />
      <LeadStageCounts />
      <NodeInfoBar />

      <PageHeader title="Service bookmarks" description="Quick access to your homelab services." />

      <div className="mb-6 space-y-3">
        <ClearableInput
          value={bookmarkSearch}
          onChange={setBookmarkSearch}
          placeholder="Search services…"
          aria-label="Search service bookmarks"
          className="min-h-11 px-3 py-2"
          wrapperClassName="w-full"
        />
        <Tabs
          aria-label="Bookmark categories"
          options={[
            { value: 'All', label: 'All' },
            ...categories.map((category) => ({ value: category, label: category })),
          ]}
          value={bookmarkCategory}
          onValueChange={setBookmarkCategory}
          className="max-w-full"
        />
      </div>

      {visibleCategories.length === 0 ? (
        <EmptyNote>No bookmarks configured.</EmptyNote>
      ) : (
        visibleCategories.map((category) => {
          const items = visibleApps((apps ?? []).filter((a) => a.category === category) ?? []);
          if (items.length === 0) return null;

          return (
            <section key={category} className="mb-8">
              <h3
                className={`mb-2 text-base font-semibold ${
                  categoryColors[category] || 'text-muted'
                }`}
              >
                {category}
              </h3>

              {items.length === 0 ? (
                <EmptyNote>Nothing in this category yet.</EmptyNote>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {items.map((app) => {
                    const Icon = app.icon;
                    return (
                      <li key={app.name}>
                        <a
                          href={app.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-full flex-col rounded-card border border-border bg-surface p-4 transition duration-200 hover:-translate-y-0.5 hover:border-primary hover:shadow-md"
                        >
                          <div className="flex items-center gap-3">
                            <Icon aria-hidden className="h-6 w-6 shrink-0 text-primary" />
                            <h4 className="text-sm font-semibold leading-tight">{app.name}</h4>
                          </div>
                          <p className="mt-1 text-sm leading-snug text-muted">{app.description}</p>
                          <ul className="mt-auto flex flex-wrap gap-1.5 pt-3">
                            <li>
                              <Badge tone={app.internal ? 'neutral' : 'success'}>
                                {app.internal ? 'LAN' : 'Public'}
                              </Badge>
                            </li>
                            {(app.tags ?? []).map((tag) => (
                              <li key={tag}>
                                <Badge>{tag}</Badge>
                              </li>
                            ))}
                          </ul>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
