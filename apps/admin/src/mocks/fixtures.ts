import type { QaGap } from '../lib/qaGaps';
import type {
  Alert,
  AlertRoutingTier,
  Anomaly,
  BacklogItem,
  Burndown,
  CaptureSourceStatus,
  CodeAnalysis,
  CodeCoverage,
  CodeFinding,
  CodeSweepRun,
  CodeSuggestion,
  Digest,
  DesignReview,
  HealthProbes,
  MainStoryGroup,
  NotificationRecord,
  Readiness,
  RecentActivityItem,
  ReleaseNote,
  Roadmap,
  ScreenshotRecord,
  SelfHealth,
  ServiceHistory,
  StorySpecs,
  Traceability,
  UxSuggestion,
  WikiArticle,
} from '../lib/helios';
import type {
  AgentObjective,
  AgentObjectivesResponse,
  AgentSkillSummary,
} from '../lib/agentSkills';
import { addIsoDays } from '../lib/burndownWindow';
import { DONE_STATES, STORY_STATE } from '../lib/po';
import type {
  Guideline,
  OracleDecision,
  OracleFocus,
  ScopeChangeRequestRecord,
  ScopeDecisionRecord,
  ScopeProfile,
} from '../lib/oracle';
import type { Lead, Message } from '../lib/types';
import type { PortfolioData } from '../hooks/usePortfolio';

const timestamp = '2026-12-12T08:00:00Z';

export const recentActivity: RecentActivityItem[] = [
  {
    identifier: 'COM-978',
    title: 'Record pickup timestamps',
    state: STORY_STATE.DONE,
    priority: 3,
    picked_at: '2026-12-16T11:40:00Z',
    finished_at: '2026-12-16T11:55:00Z',
    picked_by_agent: 'macbook',
    finished_by_agent: 'macbook',
    agent: 'macbook',
    event: 'finished',
  },
  {
    identifier: 'COM-979',
    title: 'Make it easier to review long Product Owner story titles on a narrow mobile screen',
    state: STORY_STATE.IN_PROGRESS,
    picked_at: '2026-12-16T12:15:00Z',
    finished_at: null,
    picked_by_agent: 'homelab',
    event: 'picked',
  },
];

export const captureStatus: CaptureSourceStatus[] = [
  {
    source: 'Admin dashboard usability and accessibility review',
    last_run: timestamp,
    last_success: timestamp,
    items_captured: 12,
    failures: 0,
    status: 'ok',
  },
  {
    source: 'Product Owner workflow feedback and incident follow-up',
    last_run: timestamp,
    last_success: '2026-12-11T08:00:00Z',
    items_captured: 0,
    failures: 2,
    status: 'failed',
  },
];

export const uxSuggestions: UxSuggestion[] = [
  {
    id: 'ux-1',
    title: 'Improve keyboard focus visibility on the mobile Product Owner workflow',
    description: 'Make the focused action easy to identify when reviewing suggestions by keyboard.',
    priority: 2,
    source: captureStatus[0].source,
    created_at: timestamp,
    status: 'pending',
  },
  {
    id: 'ux-2',
    title: 'Explain how to recover when a scheduled feedback capture fails',
    description: 'Give admins enough context to tell a temporary failure from a missing setup.',
    priority: 3,
    source: captureStatus[1].source,
    created_at: timestamp,
    status: 'pending',
  },
];

export const backlog: BacklogItem[] = [
  {
    identifier: 'COM-101',
    title: 'Add mock API mode for admin demos',
    state: STORY_STATE.IN_PROGRESS,
    priority: 1,
    assignee: 'Maya Chen',
    parent: 'COM-90',
    url: 'https://linear.app/complete-automate/issue/COM-101',
    description: 'Provide deterministic local data for stakeholder walkthroughs.',
    created_at: '2026-12-01T08:00:00Z',
    created_by: 'elara',
    labels: ['admin', 'developer-experience', 'profile:admin'],
    deletable: false,
  },
  {
    identifier: 'COM-102',
    title: 'Add service health trend cards',
    state: STORY_STATE.TODO,
    priority: 2,
    assignee: 'Noah Patel',
    parent: 'COM-90',
    url: 'https://linear.app/complete-automate/issue/COM-102',
    description: 'Show recent uptime and restart history for each service.',
    created_at: '2026-12-02T08:00:00Z',
    created_by: 'elara',
    labels: ['observability', 'profile:admin'],
    deletable: true,
  },
  {
    identifier: 'COM-103',
    title: 'Document incident response ownership',
    state: STORY_STATE.BACKLOG,
    priority: 3,
    assignee: null,
    parent: null,
    url: 'https://linear.app/complete-automate/issue/COM-103',
    description: null,
    created_at: '2026-12-03T08:00:00Z',
    created_by: 'elara',
    labels: ['operations', 'docs', 'profile:admin'],
    deletable: false,
  },
  {
    identifier: 'COM-104',
    title: 'Rotate staging webhook credentials',
    state: STORY_STATE.BLOCKED,
    priority: 1,
    assignee: 'Eli Brooks',
    parent: 'COM-91',
    url: 'https://linear.app/complete-automate/issue/COM-104',
    description: 'Waiting for the staging provider to approve the new callback URL.',
    created_at: '2026-12-04T08:00:00Z',
    created_by: 'elara',
    labels: ['security', 'integrations', 'profile:admin'],
    deletable: false,
  },
  {
    identifier: 'COM-105',
    title: 'Polish portfolio empty state',
    state: STORY_STATE.DONE,
    priority: 4,
    assignee: 'Maya Chen',
    parent: null,
    url: 'https://linear.app/complete-automate/issue/COM-105',
    description: 'Clarify the difference between unavailable market data and an empty account.',
    created_at: '2026-12-05T08:00:00Z',
    created_by: 'elara',
    labels: ['frontend', 'portfolio', 'profile:admin'],
    deletable: false,
  },
  {
    identifier: 'COM-106',
    title: 'Review dormant alert routes',
    state: STORY_STATE.TODO,
    priority: null,
    assignee: 'Priya Shah',
    parent: 'COM-92',
    url: null,
    description: 'Confirm that low-priority notifications remain informational only.',
    created_at: '2026-12-06T08:00:00Z',
    created_by: 'elara',
    labels: ['profile:admin'],
    deletable: true,
  },
  {
    identifier: 'COM-107',
    title: 'Consolidate release note sources',
    state: STORY_STATE.BACKLOG,
    priority: 2,
    assignee: null,
    parent: 'COM-92',
    url: 'https://linear.app/complete-automate/issue/COM-107',
    description: 'Use one normalized feed for merged changes across repositories.',
    created_by: 'elara',
    labels: ['release-management', 'profile:admin'],
    deletable: true,
  },
  {
    identifier: 'COM-108',
    title: 'Unscheduled architecture cleanup',
    state: null,
    priority: null,
    assignee: null,
    parent: null,
    url: null,
    description: 'Capture follow-up work discovered during the platform review.',
    created_at: null,
    created_by: 'elara',
    labels: ['architecture', 'profile:admin'],
    deletable: false,
  },
];

export const roadmap: Roadmap = {
  epics: [
    {
      identifier: 'COM-90',
      title: 'Admin observability',
      stories: [
        {
          identifier: 'COM-101',
          title: 'Add mock API mode for admin demos',
          priority: 1,
          state: STORY_STATE.IN_PROGRESS,
          labels: ['admin', 'developer-experience'],
          description: 'Provide deterministic local data for stakeholder walkthroughs.',
        },
        {
          identifier: 'COM-102',
          title: 'Add service health trend cards',
          priority: 2,
          state: STORY_STATE.TODO,
          labels: ['observability'],
          description: 'Show recent uptime and restart history for each service.',
        },
      ],
    },
    {
      identifier: 'COM-92',
      title: 'Operational workflows',
      stories: [
        {
          identifier: 'COM-106',
          title: 'Review dormant alert routes',
          priority: null,
          state: STORY_STATE.TODO,
          labels: [],
          description: 'Confirm that low-priority notifications remain informational only.',
        },
      ],
    },
  ],
  orphans: [
    {
      identifier: 'COM-105',
      title: 'Polish portfolio empty state',
      priority: 4,
      state: STORY_STATE.DONE,
      labels: ['frontend', 'portfolio'],
      description: 'Clarify the difference between unavailable market data and an empty account.',
    },
  ],
};

export const mainStories: MainStoryGroup[] = [
  ...roadmap.epics,
  { identifier: 'COM-91', title: 'Staging integrations' },
].map(({ identifier, title }) => {
  const children = backlog
    .filter((item) => item.parent === identifier)
    .map(({ identifier, title, state, priority }) => ({ identifier, title, state, priority }));
  return {
    identifier,
    title,
    children,
    started: children.some(
      ({ state }) =>
        state === STORY_STATE.IN_PROGRESS ||
        state === STORY_STATE.IN_REVIEW ||
        DONE_STATES.has(state ?? '')
    ),
    total_children: children.length,
    done_children: children.filter(({ state }) => DONE_STATES.has(state ?? '')).length,
  };
});

export const readiness: Readiness = {
  stories: [
    {
      identifier: 'COM-101',
      title: 'Add mock API mode for admin demos',
      state: STORY_STATE.IN_PROGRESS,
      priority: 1,
      missing_sections: [],
      parent: 'COM-90',
      epic_linked: true,
      ready: true,
      url: 'https://linear.app/complete-automate/issue/COM-101',
    },
    {
      identifier: 'COM-104',
      title: 'Rotate staging webhook credentials',
      state: STORY_STATE.BLOCKED,
      priority: 1,
      missing_sections: ['test notes', 'acceptance criteria'],
      parent: 'COM-91',
      epic_linked: true,
      ready: false,
      url: 'https://linear.app/complete-automate/issue/COM-104',
    },
    {
      identifier: 'COM-103',
      title: 'Document incident response ownership',
      state: STORY_STATE.BACKLOG,
      priority: 3,
      missing_sections: ['parent epic', 'acceptance criteria'],
      parent: null,
      epic_linked: false,
      ready: false,
      url: 'https://linear.app/complete-automate/issue/COM-103',
    },
  ],
  summary: { total: 3, ready: 1, needs_work: 2 },
};

export const burndown: Burndown = {
  empty: false,
  start: '2026-11-21',
  end: '2026-12-20',
  total: 12,
  remaining: 5,
  completed: 7,
  projected_days_to_finish: 6,
  projected_finish_date: '2026-12-26',
  rate_basis: 'last_7_days',
  points: Array.from({ length: 30 }, (_, day) => ({
    date: addIsoDays('2026-11-21', day),
    remaining: 12 - Math.floor(day / 4),
    ideal: 12 * (1 - day / 29),
    created: day === 0 ? 12 : 0,
    finished: day > 0 && day % 4 === 0 ? 1 : 0,
  })),
};

export const traceability: Traceability = {
  epics: [
    {
      identifier: 'COM-90',
      title: 'Admin observability',
      stories: [
        {
          identifier: 'COM-101',
          title: 'Add mock API mode for admin demos',
          priority: 1,
          state: STORY_STATE.IN_PROGRESS,
          labels: ['admin'],
          dependencies: [
            {
              identifier: 'COM-110',
              title: 'Shared audit event schema',
              cross_epic: true,
            },
          ],
        },
        {
          identifier: 'COM-102',
          title: 'Add service health trend cards',
          priority: 2,
          state: STORY_STATE.TODO,
          labels: ['observability'],
          dependencies: [],
        },
      ],
    },
  ],
  orphans: [
    {
      identifier: 'COM-103',
      title: 'Document incident response ownership',
      priority: 3,
      state: STORY_STATE.BACKLOG,
      labels: ['docs'],
      dependencies: [],
    },
  ],
  dependencies: [{ source: 'COM-101', target: 'COM-110', cross_epic: true }],
  shared_dependencies: [
    {
      name: 'Audit event schema',
      consumers: [{ identifier: 'COM-90', title: 'Admin observability' }],
      status: 'active',
    },
  ],
};

export const storySpecs: StorySpecs[] = [
  {
    identifier: 'COM-101',
    acceptance_criteria:
      'The admin app serves deterministic fixture responses when mock mode is enabled.',
    test_notes: 'Verify all dashboard cards render with the fixture payloads.',
    copilot_prompt:
      'Implement a small MSW-backed demo mode without changing production API clients.',
    blocked_by: [],
    test_evidence: [],
    started_at: '2026-12-10T08:00:00Z',
    completed_at: null,
  },
  {
    identifier: 'COM-104',
    acceptance_criteria: 'Webhook credentials can be rotated without downtime.',
    test_notes: 'Exercise rotation against staging and verify delivery retries.',
    copilot_prompt: 'Audit the webhook credential rotation path and add safe rollback handling.',
    blocked_by: ['staging provider approval'],
    test_evidence: [],
    started_at: null,
    completed_at: null,
  },
  {
    identifier: 'COM-105',
    acceptance_criteria: 'The portfolio page clearly explains unavailable holdings data.',
    test_notes: 'Check the empty and market-closed states on desktop and mobile.',
    copilot_prompt:
      'Polish the portfolio empty state while preserving the existing visual language.',
    blocked_by: [],
    test_evidence: [],
    started_at: '2026-12-06T08:00:00Z',
    completed_at: '2026-12-08T08:00:00Z',
  },
];

export const focus: string | null = 'Make admin observability trustworthy during incident response';

export const codeAnalyses: CodeAnalysis[] = [
  {
    identifier: 'COM-101',
    title: 'Add mock API mode for admin demos',
    affected_files: ['apps/admin/src/mocks/handlers.ts', 'apps/admin/src/mocks/fixtures.ts'],
    risk: 'low',
    effort: 'medium',
    notes:
      'Fixture data is isolated from production API clients and can be disabled by environment.',
    code_inspected: true,
    standards: ['deterministic fixtures', 'typed API boundaries'],
  },
  {
    identifier: 'COM-104',
    title: 'Rotate staging webhook credentials',
    affected_files: [],
    risk: 'unknown',
    effort: 'unknown',
    notes: 'Repository access was unavailable when this analysis was generated.',
    code_inspected: false,
    standards: [],
  },
  {
    identifier: 'COM-109',
    title: 'Retry failed notification delivery',
    affected_files: ['services/notifications/retry.ts', 'services/notifications/worker.ts'],
    risk: 'high',
    effort: 'large',
    notes:
      'Retry changes can duplicate outbound messages unless idempotency keys are persisted before dispatch.',
    code_inspected: true,
    standards: ['idempotent side effects', 'bounded retries', 'structured logging'],
  },
];

export const codeSuggestions: CodeSuggestion[] = [
  {
    id: 'suggestion-101',
    title: 'Add fixture contract checks to admin CI',
    description: 'Run TypeScript compilation over mock fixtures to catch API shape drift.',
    affected_files: ['apps/admin/src/mocks/fixtures.ts'],
    risk: 'low',
    effort: 'small',
    rationale: 'The fixtures are a useful executable contract for the dashboard payloads.',
    priority_suggestion: 2,
    status: 'pending',
    created_at: timestamp,
    created_identifier: null,
  },
  {
    id: 'suggestion-109',
    title: 'Persist notification idempotency keys',
    description:
      'Protect retry workers from sending duplicate notifications after a process restart.',
    affected_files: ['services/notifications/retry.ts'],
    risk: 'high',
    effort: 'large',
    rationale: 'The current retry boundary cannot distinguish a timeout after successful delivery.',
    priority_suggestion: 1,
    status: 'pending',
    created_at: '2026-12-11T08:00:00Z',
    created_identifier: null,
  },
];

export const codeCoverage: CodeCoverage = {
  total_units: 100,
  analysed: 5,
  stale: 12,
  unknown: 83,
  pct_analysed: 5,
  pct_stale: 12,
  pct_unknown: 83,
  last_sweep_at: '2026-12-23T04:00:00Z',
};

export const codeFindings: CodeFinding[] = [
  {
    id: 'cf-111111111111',
    fingerprint: 'fp-code-finding-1',
    rule_id: 'missing-pytest-gate',
    category: 'missing-test',
    severity: 'high',
    repo: 'micro-army',
    unit_id: 'micro-army:services/hestia/src/example.py',
    file: 'services/hestia/src/example.py',
    line: 42,
    title: 'Missing pytest gate for new helper',
    evidence: 'New helper has no targeted pytest coverage.',
    what_to_fix: 'Add a focused pytest test for the helper.',
    suggested_ticket_title: 'Add pytest coverage for the helper',
    suggested_ticket_description: 'Cover the helper with targeted tests.',
    status: 'pending',
    created_identifier: null,
    dismiss_reason: '',
    sweep_run_id: 'sweep-20261223-04',
    first_seen_at: '2026-12-23T04:00:00Z',
    last_seen_at: '2026-12-23T04:00:00Z',
    seen_count: 1,
    created_at: '2026-12-23T04:00:00Z',
    updated_at: '2026-12-23T04:00:00Z',
  },
  {
    id: 'cf-222222222222',
    fingerprint: 'fp-code-finding-2',
    rule_id: 'hand-rolled-ui-component',
    category: 'standardisation',
    severity: 'medium',
    repo: 'web',
    unit_id: 'web:apps/admin/src/components/Example.tsx',
    file: 'apps/admin/src/components/Example.tsx',
    line: 17,
    title: 'Hand-rolled badge instead of shared component',
    evidence: 'Custom pill duplicates Badge styling.',
    what_to_fix: 'Use the shared Badge component.',
    suggested_ticket_title: 'Reuse shared Badge component',
    suggested_ticket_description: 'Replace hand-rolled badge with shared Badge.',
    status: 'pending',
    created_identifier: null,
    dismiss_reason: '',
    sweep_run_id: 'sweep-20261223-04',
    first_seen_at: '2026-12-23T04:00:00Z',
    last_seen_at: '2026-12-23T04:00:00Z',
    seen_count: 1,
    created_at: '2026-12-23T04:00:00Z',
    updated_at: '2026-12-23T04:00:00Z',
  },
];

export const codeSweepRuns: CodeSweepRun[] = [
  {
    id: 'sweep-20261223-04',
    started_at: '2026-12-23T04:00:00Z',
    finished_at: '2026-12-23T04:01:10Z',
    status: 'completed',
    next_run_at: '2026-12-23T05:00:00Z',
    items_scanned: 100,
    findings_count: 2,
  },
];

export const selfHealth: SelfHealth = {
  service: 'hestia',
  status: 'healthy',
  version: '2026.12.12',
  uptime_seconds: 864320,
  memory_rss_mb: 284,
  pid: 4217,
  dependencies: [
    { name: 'PostgreSQL', status: 'up', latency_ms: 12, error: null },
    { name: 'Loki', status: 'down', latency_ms: null, error: 'Connection refused' },
    { name: 'GitHub API', status: 'up', latency_ms: 96, error: null },
  ],
  metrics: [
    {
      key: 'uptime',
      label: 'Uptime',
      unit: '%',
      value: 99.98,
      warn: 99.9,
      critical: 99,
      direction: 'higher_is_better',
      status: 'healthy',
    },
    {
      key: 'error_rate',
      label: 'Error rate',
      unit: '%',
      value: 0.21,
      warn: 1,
      critical: 5,
      direction: 'lower_is_better',
      status: 'healthy',
    },
    {
      key: 'p95_latency',
      label: 'P95 latency',
      unit: 'ms',
      value: 182,
      warn: 400,
      critical: 1000,
      direction: 'lower_is_better',
      status: 'healthy',
    },
  ],
  checked_at: timestamp,
};

export const serviceStatus: {
  services: {
    name: string;
    status: string;
    latency_ms: number | null;
    error: string | null;
    checked_at: string;
    version: string;
  }[];
} = {
  services: [
    {
      name: 'hestia',
      status: 'up',
      latency_ms: 18,
      error: null,
      checked_at: timestamp,
      version: '2026.12.12',
    },
    {
      name: 'sophia',
      status: 'up',
      latency_ms: 42,
      error: null,
      checked_at: timestamp,
      version: '2026.12.10',
    },
    {
      name: 'apollo',
      status: 'up',
      latency_ms: 55,
      error: null,
      checked_at: timestamp,
      version: '2026.12.08',
    },
    {
      name: 'loki',
      status: 'down',
      latency_ms: null,
      error: 'Connection refused',
      checked_at: timestamp,
      version: '2.9.4',
    },
    {
      name: 'postgres',
      status: 'up',
      latency_ms: 11,
      error: null,
      checked_at: timestamp,
      version: '16.4',
    },
    {
      name: 'redis',
      status: 'up',
      latency_ms: 7,
      error: null,
      checked_at: timestamp,
      version: '7.2.5',
    },
  ],
};

export const serviceHistory: ServiceHistory = {
  name: 'hestia',
  timeline: [
    { ts: 1797062400, up: 1 },
    { ts: 1797066000, up: 1 },
    { ts: 1797069600, up: 1 },
    { ts: 1797073200, up: 0 },
    { ts: 1797076800, up: 1 },
    { ts: 1797080400, up: 1 },
  ],
  restarts: 1,
  errors: 3,
};

export const anomalies: Anomaly[] = [
  {
    service: 'loki',
    metric: 'availability',
    value: '0%',
    baseline: '99.9%',
    severity: 'critical',
    cause: 'The log gateway is refusing connections from the admin cluster.',
    grafana_url: 'https://grafana.example.com/d/loki',
    loki_url: null,
    observed_at: timestamp,
  },
  {
    service: 'sophia',
    metric: 'p95_latency',
    value: '820 ms',
    baseline: '240 ms',
    severity: 'warning',
    cause: 'A larger-than-usual indexing batch is consuming worker capacity.',
    grafana_url: 'https://grafana.example.com/d/sophia',
    loki_url: 'https://loki.example.com/explore',
    observed_at: '2026-12-12T07:45:00Z',
  },
];

export const alerts: Alert[] = [
  {
    id: 'alert-loki-down',
    source: 'prometheus',
    name: 'LokiUnavailable',
    severity: 'critical',
    labels: { service: 'loki', environment: 'production' },
    acknowledged: false,
    muted_until: null,
    snoozed_until: null,
  },
  {
    id: 'alert-sophia-latency',
    source: 'prometheus',
    name: 'SophiaHighLatency',
    severity: 'warning',
    labels: { service: 'sophia', environment: 'production' },
    acknowledged: true,
    muted_until: null,
    snoozed_until: '2026-12-12T09:00:00Z',
  },
  {
    id: 'alert-release-complete',
    source: 'deployments',
    name: 'ReleaseCompleted',
    severity: 'info',
    labels: { service: 'hestia', environment: 'production' },
    acknowledged: true,
    muted_until: null,
    snoozed_until: null,
  },
];

export const alertRouting: AlertRoutingTier[] = [
  {
    tier: 'critical',
    channels: ['webpush', 'telegram', 'email'],
    ack_minutes: 5,
    escalate_to: 'on-call',
    business_hours_only: false,
    enabled: true,
  },
  {
    tier: 'warning',
    channels: ['webpush', 'email'],
    ack_minutes: 30,
    escalate_to: 'platform-team',
    business_hours_only: false,
    enabled: true,
  },
  {
    tier: 'info',
    channels: ['inapp'],
    ack_minutes: 0,
    escalate_to: 'none',
    business_hours_only: true,
    enabled: true,
  },
];

export const releaseNotes: ReleaseNote[] = [
  {
    repo: 'vimalmenon/web',
    number: 412,
    title: 'Add service history timeline to admin',
    merged_at: '2026-12-11T16:30:00Z',
    html_url: 'https://github.com/vimalmenon/web/pull/412',
  },
  {
    repo: 'vimalmenon/hestia',
    number: 87,
    title: 'Expose alert routing configuration',
    merged_at: '2026-12-10T14:10:00Z',
    html_url: 'https://github.com/vimalmenon/hestia/pull/87',
  },
];

export const digest: Digest = {
  digest: `Operations remained stable through the morning deployment window. Hestia served admin traffic within the expected latency budget, and the latest release completed without rollback. The portfolio feed is current, while the Sophia indexer is processing a larger batch than usual.

The main exception is Loki availability. The log gateway has refused connections since 07:32 UTC, which limits incident investigation but does not currently affect request serving. The platform team should restore Loki before the next release review and confirm that buffered logs are replayed in order.

Product work is concentrated on admin observability and demo readiness. COM-101 is in progress, COM-102 is ready for pickup, and COM-104 remains blocked on staging provider approval. No customer-facing notification delivery failures were observed in the last reporting interval.`,
  created_at: timestamp,
};

export const wikiAiTeam: WikiArticle = {
  id: 'ai-team',
  title: 'AI Team',
  content:
    '# AI Team\n\nThe AI team maintains Sophia, Apollo, and Oracle workflows for Complete Automate.\n\n' +
    '### Quality Analyst\n\nIndependently verifies each structured acceptance criterion while a story is In Review. ' +
    'Sign-off requires clickable evidence such as test or coverage results, CI runs, or live tag read-back. ' +
    'A pass moves the story to Done; a fail returns it to In Progress with actionable findings.',
  tags: ['ai', 'team', 'operations'],
};

const oracleGuideline: Guideline = {
  id: 'guideline-1',
  title: 'Prefer reversible changes',
  content: 'Make operational changes easy to roll back and verify.',
  category: 'operations',
  priority: 1,
  tags: ['reliability', 'rollbacks'],
  created_at: '2026-11-01T08:00:00Z',
  updated_at: timestamp,
};

const oracleDecision: OracleDecision = {
  id: 'decision-1',
  question: 'Should demo mode ship behind an environment flag?',
  decision: 'Yes, keep mock responses opt-in and isolated from production.',
  rationale: 'An explicit flag prevents accidental demo data exposure in live environments.',
  clarifying_question: '',
  guidelines_used: ['guideline-1'],
  correct: true,
  created_at: '2026-12-11T08:00:00Z',
};

export const oracleFocus: OracleFocus = {
  focus: 'Operational safety for admin automation',
  top_guidelines: [oracleGuideline],
  recent_decisions: [oracleDecision],
  focused: ['reversible changes', 'typed boundaries'],
  defocused: ['unbounded automation'],
};

export const scopeProfiles: ScopeProfile[] = [
  {
    name: 'admin',
    label: 'Admin',
    scope_text: 'Make admin automation safe and observable.',
    in_scope: ['Operations'],
    out_of_scope: [],
    business_intent: { product: '', audience: '', goals: [], outcomes: [] },
    created_at: timestamp,
    updated_at: timestamp,
  },
  {
    name: 'completeautomate',
    label: 'Complete Automate',
    scope_text: 'Improve team workflows.',
    in_scope: ['Workflow automation'],
    out_of_scope: [],
    business_intent: {
      product: 'Workflow automation',
      audience: 'Operations teams',
      goals: ['Automate support handoffs'],
      outcomes: ['Reduce manual follow-up'],
    },
    created_at: timestamp,
    updated_at: timestamp,
  },
  {
    name: 'vimalmenon',
    label: 'Vimal Menon',
    scope_text: 'Showcase personal projects and experience.',
    in_scope: ['Personal portfolio'],
    out_of_scope: [],
    business_intent: {
      product: 'Personal portfolio',
      audience: 'Visitors exploring past work',
      goals: ['Showcase selected projects'],
      outcomes: ['Make projects and experience easy to find'],
    },
    created_at: timestamp,
    updated_at: timestamp,
  },
];

export const scopeChangeRequests: ScopeChangeRequestRecord[] = [
  {
    id: 'scope-request-draft',
    status: 'Draft',
    requested_by: 'owner@example.com',
    requested_at: timestamp,
    note: 'Clarify the admin scope.',
    base_version: 3,
    proposed_scope_text: 'Admin workflow orchestration and observability.',
    proposed_in_scope: ['workflow orchestration'],
    proposed_out_of_scope: ['billing'],
    duplicate_candidates: [
      {
        request_id: 'scope-request-submitted',
        status: 'Submitted',
        similarity: 0.8,
        reasons: ['overlapping_scope_entries'],
        shared_in_scope: ['workflow orchestration'],
        shared_out_of_scope: [],
      },
    ],
    reviewer: null,
    reviewed_at: null,
    review_note: null,
    applied_version: null,
  },
  {
    id: 'scope-request-submitted',
    status: 'Submitted',
    requested_by: 'owner@example.com',
    requested_at: timestamp,
    note: 'Add incident review support.',
    base_version: 3,
    proposed_scope_text: 'Incident review support.',
    proposed_in_scope: ['incident review', 'workflow orchestration'],
    proposed_out_of_scope: [],
    reviewer: null,
    reviewed_at: null,
    review_note: null,
    applied_version: null,
  },
  {
    id: 'scope-request-review',
    status: 'Under Review',
    requested_by: 'owner@example.com',
    requested_at: timestamp,
    note: 'Review operational boundaries.',
    base_version: 3,
    proposed_scope_text: 'Operational boundary review.',
    proposed_in_scope: ['operations'],
    proposed_out_of_scope: [],
    reviewer: 'reviewer@example.com',
    reviewed_at: timestamp,
    review_note: null,
    applied_version: null,
  },
  {
    id: 'scope-request-approved',
    status: 'Approved',
    requested_by: 'owner@example.com',
    requested_at: timestamp,
    note: 'Approved scope update.',
    base_version: 3,
    proposed_scope_text: 'Approved scope update.',
    proposed_in_scope: ['approved work'],
    proposed_out_of_scope: [],
    reviewer: 'reviewer@example.com',
    reviewed_at: timestamp,
    review_note: 'Looks good.',
    applied_version: 4,
    linked_stories: [
      {
        identifier: 'COM-8001',
        title: 'Approved scope follow-up',
        url: null,
        priority: 2,
        created_at: timestamp,
      },
    ],
  },
];

export const scopeChangeDecisions: ScopeDecisionRecord[] = [
  {
    id: 'scope-decision-submitted',
    request_id: 'scope-request-submitted',
    reviewer: 'owner@example.com',
    timestamp,
    decision: 'Submitted',
    rationale: 'Ready for review.',
    from_status: 'Draft',
    to_status: 'Submitted',
  },
];

export const guidelines: Guideline[] = [
  oracleGuideline,
  {
    id: 'guideline-2',
    title: 'Show degraded dependencies explicitly',
    content: 'Do not represent a dependency outage as a healthy empty state.',
    category: 'observability',
    priority: 2,
    tags: ['health', 'errors'],
    created_at: '2026-11-04T08:00:00Z',
    updated_at: timestamp,
  },
];

export const notifications: NotificationRecord[] = [
  {
    id: 'notification-1',
    title: 'Loki is unavailable',
    body: 'The log gateway is refusing connections from the admin cluster.',
    sender: 'Hestia',
    created_at: timestamp,
  },
  {
    id: 'notification-2',
    title: 'Release completed',
    body: 'The admin observability release completed successfully.',
    sender: 'Deployments',
    created_at: '2026-12-11T16:31:00Z',
  },
];

export const screenshots: ScreenshotRecord[] = [
  {
    id: 'screenshot-1',
    name: 'Admin dashboard',
    scene: 'dashboard',
    website: 'admin.completeautomate.com',
    s3_key: null,
    url: 'https://cdn.example.com/screenshots/admin-dashboard.png',
    source_url: 'https://admin.completeautomate.com',
    viewport: '1440x900',
    scope: 'admin',
    created_at: '2026-12-09T08:00:00Z',
  },
  {
    id: 'screenshot-2',
    name: 'Alert center',
    scene: 'alerts',
    website: 'admin.completeautomate.com',
    s3_key: 'screenshots/alert-center.png',
    url: null,
    source_url: 'https://admin.completeautomate.com/alerts',
    viewport: '1280x800',
    scope: 'admin',
    created_at: '2026-12-10T08:00:00Z',
  },
];

export const designReviews: DesignReview[] = [
  {
    id: 'review-1',
    title: 'Design review: Admin dashboard',
    target: 'screenshot:screenshot-1',
    status: 'proposed',
    decision: 'Apply 2 UI/UX improvements',
    rationale:
      'Suggestions:\n[high] Use Badge — Replace ad-hoc status pills with the shared Badge component.\nComponent: Badge · Standard: design-standards\nWarnings:\nReview is based on the latest captured admin dashboard screenshot.',
    author: 'Designer',
    version: 2,
    versions: [
      {
        version: 1,
        decision: 'Apply 1 UI/UX improvement',
        rationale: 'Initial review rationale.',
        author: 'Designer',
        created_at: '2026-12-11T08:00:00Z',
      },
      {
        version: 2,
        decision: 'Apply 2 UI/UX improvements',
        rationale:
          'Suggestions:\n[high] Use Badge — Replace ad-hoc status pills with the shared Badge component.\nComponent: Badge · Standard: design-standards\nWarnings:\nReview is based on the latest captured admin dashboard screenshot.',
        author: 'Designer',
        created_at: '2026-12-12T08:00:00Z',
      },
    ],
    created_at: '2026-12-11T08:00:00Z',
    updated_at: '2026-12-12T08:00:00Z',
  },
];

export const messages: Message[] = [];

export const leads: Lead[] = [
  {
    id: 'lead-1',
    source: 'website',
    url: 'https://example.com/ops',
    title: 'Platform reliability review',
    company: 'Northstar Labs',
    score: 92,
    pain_point: 'Incident response depends on fragmented dashboards and manual triage.',
    fit_reason: 'Their team already operates cloud services and needs unified automation.',
    angle: 'Lead with an observability workflow that turns alerts into owned actions.',
    urgency: 'high',
    state: 'new',
    seen_at: timestamp,
    website: 'https://northstarlabs.example',
    linkedin: 'https://linkedin.com/company/northstar-labs',
    contact_name: 'Avery Morgan',
    contact_email: 'avery@northstarlabs.example',
    recent_news: ['Opened a second engineering hub', 'Published a reliability hiring plan'],
    tech_stack: ['Kubernetes', 'PostgreSQL', 'Terraform'],
    funding: 'Series B',
    budget_min: 40000,
    budget_max: 90000,
    budget_confidence: 'medium',
    enriched_at: timestamp,
    history: [{ state: 'new', at: timestamp }],
  },
  {
    id: 'lead-2',
    source: 'referral',
    url: 'https://example.com/commerce',
    title: 'AI-assisted support operations',
    company: 'Cedar Commerce',
    score: 74,
    pain_point: 'Support escalations are slow when context is spread across tools.',
    fit_reason: 'A small operations team can benefit from grounded internal search.',
    angle: 'Offer a focused pilot around support handoff summaries.',
    urgency: 'medium',
    state: 'contacted',
    seen_at: '2026-12-10T08:00:00Z',
    website: 'https://cedarcommerce.example',
    linkedin: null,
    contact_name: 'Jordan Lee',
    contact_email: null,
    recent_news: ['Launched a new B2B checkout'],
    tech_stack: ['React', 'Stripe', 'Node.js'],
    funding: null,
    budget_min: 15000,
    budget_max: 35000,
    budget_confidence: 'low',
    enriched_at: '2026-12-10T09:00:00Z',
    history: [
      { state: 'new', at: '2026-12-09T08:00:00Z' },
      { state: 'contacted', at: '2026-12-10T08:00:00Z' },
    ],
  },
  {
    id: 'lead-3',
    source: 'conference',
    url: 'https://example.com/health',
    title: 'Workflow automation for clinical teams',
    company: null,
    score: 41,
    pain_point: 'Manual approvals slow down internal research workflows.',
    fit_reason: 'The use case is promising but the buyer and budget are unclear.',
    angle: 'Validate compliance requirements before proposing implementation work.',
    urgency: 'low',
    state: 'qualified',
    seen_at: '2026-12-08T08:00:00Z',
    website: null,
    linkedin: null,
    contact_name: null,
    contact_email: null,
    recent_news: [],
    tech_stack: ['Python'],
    funding: 'Bootstrapped',
    budget_min: null,
    budget_max: null,
    budget_confidence: null,
    enriched_at: null,
    history: [{ state: 'qualified', at: '2026-12-08T08:00:00Z' }],
  },
];

export const portfolio: PortfolioData = {
  holdings: [
    {
      ticker: 'MSFT',
      name: 'Microsoft',
      shares: 18,
      price: 482.12,
      change_pct: 1.24,
      change_dollar: 5.9,
      total_value: 8678.16,
      total_pnl: 1280.16,
      unit: 'shares',
      cost_basis: 411,
      cost_value: 7398,
      total_return: 1280.16,
      total_return_pct: 17.31,
    },
    {
      ticker: 'GLD',
      name: 'Gold bullion',
      shares: 42,
      price: 78.4,
      change_pct: -0.35,
      change_dollar: -0.28,
      total_value: 3292.8,
      total_pnl: 214.8,
      unit: 'g',
      cost_basis: 73.29,
      cost_value: 3078,
      total_return: 214.8,
      total_return_pct: 6.98,
    },
    {
      ticker: 'VTI',
      name: 'Vanguard Total Stock Market ETF',
      shares: 12,
      price: 302.5,
      change_pct: 0.64,
      change_dollar: 1.92,
      total_value: 3630,
      total_pnl: 0,
      unit: 'shares',
      cost_basis: null,
      cost_value: null,
      total_return: null,
      total_return_pct: null,
    },
  ],
  total_value: 15600.96,
  total_pnl: 1494.96,
  updated_at: timestamp,
  market_open: false,
};

export const nodes: {
  name: string;
  status: string;
  cpu: number;
  memory: number;
}[] = [
  { name: 'admin-1', status: 'ready', cpu: 38, memory: 54 },
  { name: 'worker-1', status: 'ready', cpu: 67, memory: 71 },
  { name: 'worker-2', status: 'degraded', cpu: 91, memory: 88 },
];

export const healthProbes: HealthProbes = {
  status: 'degraded',
  checked_at: '2026-12-15T11:00:00Z',
  probes: [
    {
      name: 'clio',
      status: 'ok',
      latency_ms: 12.3,
      error: null,
      failure_state: null,
      checked_at: '2026-12-15T11:00:00Z',
    },
    {
      name: 'pythia',
      status: 'ok',
      latency_ms: 48.1,
      error: null,
      failure_state: null,
      checked_at: '2026-12-15T11:00:00Z',
    },
    {
      name: 'athena',
      status: 'ok',
      latency_ms: 33.7,
      error: null,
      failure_state: null,
      checked_at: '2026-12-15T11:00:00Z',
    },
    {
      name: 'prometheus',
      status: 'fail',
      latency_ms: null,
      error: 'timed out',
      failure_state: 'timeout',
      checked_at: '2026-12-15T11:00:00Z',
    },
    {
      name: 'loki',
      status: 'ok',
      latency_ms: 21.9,
      error: null,
      failure_state: null,
      checked_at: '2026-12-15T11:00:00Z',
    },
  ],
};

const createdSkill = {
  id: 'oracle-scope-review',
  name: 'Scope review',
  description: 'Check new stories against the active profile before triage.',
  scope: 'profile_role',
  scope_id: 'completeautomate:oracle',
  profile_id: 'completeautomate',
  agent_id: 'oracle',
  created_at: '2026-12-19T05:00:00Z',
  updated_at: '2026-12-19T05:00:00Z',
  version: 1,
} as const;
const skillDigestRun = 'digest-2026-12-22';

export const agentSkillSummaries: Record<string, AgentSkillSummary> = {
  oracle: {
    agent_id: 'oracle',
    profile: 'completeautomate',
    profile_id: 'completeautomate',
    created: [createdSkill],
    enhanced: {
      completeautomate: [
        {
          ...createdSkill,
          version: 2,
          updated_at: '2026-12-22T05:00:00Z',
          digest_run_id: skillDigestRun,
        },
      ],
      '': [
        {
          id: 'oracle-triage',
          name: 'Backlog triage',
          scope: 'role',
          version: 3,
          updated_at: '2026-12-22T05:00:00Z',
          digest_run_id: skillDigestRun,
        },
      ],
    },
    shared: [
      {
        id: 'evidence-check',
        name: 'Evidence check',
        description: 'Link recommendations to a source.',
        scope: 'shared',
      },
    ],
    inherited: [
      {
        id: 'delivery-guardrails',
        name: 'Delivery guardrails',
        description: 'Flag work without clear ownership.',
        scope: 'profile',
        scope_key: 'profile:completeautomate',
        profile_id: 'completeautomate',
        source: 'profile registry',
        source_agent: 'product-owner',
      },
    ],
    counts: { created: 1, enhanced: 2, shared: 1, inherited: 1 },
    kill_switch: { disabled: false },
    last_digest_run_id: skillDigestRun,
  },
};

const oracleObjectives: AgentObjective[] = [
  {
    text: 'Keep backlog decisions aligned with the active profile.',
    metric: 'Every triaged story has an explicit scope decision.',
    source: 'role charter',
    responsibility: 'Scope governance',
  },
];

export const agentObjectives: Record<string, AgentObjectivesResponse> = {
  oracle: {
    agent_id: 'oracle',
    role_id: 'oracle',
    agent_name: 'Oracle',
    role: 'Scope governance',
    profile: 'completeautomate',
    profile_id: 'completeautomate',
    source: 'role charter',
    objectives: oracleObjectives,
    items: oracleObjectives,
    responsibilities: ['Scope governance'],
    version: 1,
    stored: true,
  },
};

export const agentSelfImprovement = {
  generated_at: '2026-12-22T12:00:00+00:00',
  history_days: 14,
  lesson_cap: 20,
  agent_count: 2,
  agents: [
    {
      agent_id: 'oracle',
      acceptance_rate: 0.75,
      accepted: 3,
      rejected: 1,
      feedback_total: 4,
      total_outcomes: 6,
      history: [
        {
          date: '2026-12-21',
          accepted: 2,
          rejected: 1,
          feedback_total: 3,
          acceptance_rate: 0.6667,
        },
        { date: '2026-12-22', accepted: 1, rejected: 0, feedback_total: 1, acceptance_rate: 1 },
      ],
      lesson_count: 2,
      retired_lesson_count: 1,
      total_lessons: 3,
      lesson_cap: 20,
      lesson_set_over_cap: false,
      digest_success: true,
      digest_last_status: 'success',
      digest_last_run_at: '2026-12-22T05:00:00+00:00',
      digest_last_success_at: '2026-12-22T05:00:00+00:00',
      digest_last_error: '',
      digest_stale: false,
    },
    {
      agent_id: 'code-analyst',
      acceptance_rate: null,
      accepted: 0,
      rejected: 0,
      feedback_total: 0,
      total_outcomes: 2,
      history: [],
      lesson_count: 20,
      retired_lesson_count: 1,
      total_lessons: 21,
      lesson_cap: 20,
      lesson_set_over_cap: true,
      digest_success: false,
      digest_last_status: 'failed',
      digest_last_run_at: '2026-12-20T05:00:00+00:00',
      digest_last_success_at: '2026-12-20T05:00:00+00:00',
      digest_last_error: 'model offline',
      digest_stale: true,
    },
  ],
  digest_job: {
    last_run_at: '2026-12-22T05:00:00+00:00',
    last_status: 'success',
    last_success_at: '2026-12-22T05:00:00+00:00',
    last_error: '',
    stale: false,
    stale_hours: 30,
  },
  alerts: [
    {
      kind: 'lesson_set_over_cap',
      agent_id: 'code-analyst',
      severity: 'critical',
      message: 'Lesson set for code-analyst has 21 lessons (cap 20)',
      value: 21,
      limit: 20,
    },
  ],
  errors: [],
};

export const agentOutcomes = {
  oracle: [
    {
      id: 'out_demo_1',
      agent_id: 'oracle',
      source: 'COM-1011',
      signal: 'accepted',
      story_id: 'COM-1011',
      timestamp: '2026-12-22T08:00:00+00:00',
      evidence: 'Scope decision accepted by reviewer',
      evidence_url: 'https://admin.completeautomate.com/stories/COM-1011',
      evidence_links: ['https://admin.completeautomate.com/stories/COM-1011'],
      details: {},
    },
    {
      id: 'out_demo_2',
      agent_id: 'oracle',
      source: 'COM-1012',
      signal: 'rejected',
      story_id: 'COM-1012',
      timestamp: '2026-12-21T08:00:00+00:00',
      evidence: 'Proposal dismissed during review',
      evidence_url: null,
      evidence_links: [],
      details: {},
    },
  ],
};

export const agentLessons = {
  oracle: [
    {
      id: 'lesson-demo-1',
      agent_id: 'oracle',
      text: 'Cite the scope decision and evidence before recommending a change.',
      source_outcome_id: 'out_demo_1',
      evidence: 'Scope decision accepted by reviewer',
      provenance: {
        source_outcome_id: 'out_demo_1',
        evidence: 'Scope decision accepted by reviewer',
      },
      created_at: '2026-12-22T08:05:00+00:00',
      hit_count: 3,
      status: 'active',
      retired_at: null,
      scope: 'role',
      scope_id: 'oracle',
      profile_id: '',
      evidence_count: 1,
      version: 1,
      updated_at: '2026-12-22T08:05:00+00:00',
      approvals: [],
      history: [],
    },
    {
      id: 'lesson-demo-2',
      agent_id: 'oracle',
      text: 'Avoid re-litigating retired scope decisions.',
      source_outcome_id: 'out_demo_2',
      evidence: 'Proposal dismissed during review',
      provenance: { source_outcome_id: 'out_demo_2', evidence: 'Proposal dismissed during review' },
      created_at: '2026-12-21T08:05:00+00:00',
      hit_count: 1,
      status: 'retired',
      retired_at: '2026-12-22T08:10:00+00:00',
      scope: 'role',
      scope_id: 'oracle',
      profile_id: '',
      evidence_count: 1,
      version: 2,
      updated_at: '2026-12-22T08:10:00+00:00',
      approvals: [],
      history: [],
    },
  ],
};

export const qaGaps: QaGap[] = [
  {
    id: 'gap-demo-1',
    fingerprint: 'fp-demo-1',
    category: 'missing_acceptance_criteria',
    severity: 'medium',
    title: 'Story COM-999 is missing acceptance criteria',
    description: 'Story COM-999 has no real acceptance criteria in its description or specs.',
    evidence: 'state=Backlog',
    subject_type: 'story',
    subject_id: 'COM-999',
    source: 'qa-scanner',
    status: 'open',
    triage_note: '',
    triaged_by: '',
    triaged_at: null,
    first_seen_at: '2026-12-26T08:00:00+00:00',
    last_seen_at: '2026-12-26T08:00:00+00:00',
    seen_count: 1,
    created_at: '2026-12-26T08:00:00+00:00',
    updated_at: '2026-12-26T08:00:00+00:00',
    history: [],
  },
  {
    id: 'gap-demo-2',
    fingerprint: 'fp-demo-2',
    category: 'undocumented_business_flow',
    severity: 'medium',
    title: 'Business flow "Analytics" is undocumented',
    description: 'Feature "Analytics" exposes routes/endpoints but has no linked wiki article.',
    evidence: 'routes=["/analytics"]',
    subject_type: 'feature',
    subject_id: 'analytics',
    source: 'qa-scanner',
    status: 'open',
    triage_note: '',
    triaged_by: '',
    triaged_at: null,
    first_seen_at: '2026-12-26T08:00:00+00:00',
    last_seen_at: '2026-12-26T08:00:00+00:00',
    seen_count: 1,
    created_at: '2026-12-26T08:00:00+00:00',
    updated_at: '2026-12-26T08:00:00+00:00',
    history: [],
  },
];
