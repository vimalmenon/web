// Route path constants - single source of truth for all navigation paths
export const ROUTES = {
  HOME: '/',
  CHAT: '/chat',

  // Work section
  WORK: {
    STORIES: '/work/stories',
    EPICS: '/work/epics',
    BURNDOWN: '/work/stories/burndown',
    IMPROVEMENTS: '/work/improvements',
    LLM_CONFIG: '/work/llm-config',
    YOUTUBE_SCRIPT: '/work/youtube-script',
    BLOG_SCRIPT: '/work/blog-script',
    MARKETING: '/work/marketing',
    PAGE_ENHANCEMENT: '/work/page-enhancement',
  },

  // Docs section
  DOCS: {
    FEATURES: '/features',
    WIKI: '/wiki',
    KNOWLEDGE_HUB: '/knowledge-hub',
  },

  // Stories section
  STORIES: {
    BACKLOG: '/stories/backlog',
  },

  // Team section
  TEAM: {
    OVERVIEW: '/team',
    APOLLO: '/team/apollo',
    QUALITY_ANALYST: '/team/quality-analyst',
    QA_GAP_REGISTER: '/team/quality-analyst/gaps',
  },

  // Agents
  AGENTS: '/agents',

  // Observability section
  OBSERVABILITY: {
    HUB: '/observability',
    LOGS: '/logs',
    METRICS: '/metrics',
    ALERTS: '/alerts',
    ANOMALIES: '/anomalies',
  },

  // Infrastructure section
  INFRASTRUCTURE: {
    SERVICES: '/infrastructure/services',
    ARCHITECTURE: '/infrastructure/architecture',
  },

  // Legacy
  SOPHIA_QA: '/sophia-qa',
} as const;

// Helper to get route labels for breadcrumbs
export const ROUTE_LABELS: Record<string, string> = {
  [ROUTES.HOME]: 'Home',
  [ROUTES.CHAT]: 'Chat',
  [ROUTES.WORK.STORIES]: 'Stories',
  [ROUTES.WORK.EPICS]: 'Epics',
  [ROUTES.WORK.BURNDOWN]: 'Burndown',
  [ROUTES.WORK.IMPROVEMENTS]: 'Improvements',
  [ROUTES.WORK.LLM_CONFIG]: 'LLM Config',
  [ROUTES.WORK.YOUTUBE_SCRIPT]: 'YouTube Script',
  [ROUTES.WORK.BLOG_SCRIPT]: 'Blog Script',
  [ROUTES.WORK.MARKETING]: 'Marketing',
  [ROUTES.WORK.PAGE_ENHANCEMENT]: 'Page Enhancement',
  [ROUTES.DOCS.FEATURES]: 'Features',
  [ROUTES.DOCS.WIKI]: 'Wiki',
  [ROUTES.DOCS.KNOWLEDGE_HUB]: 'Knowledge Hub',
  [ROUTES.STORIES.BACKLOG]: 'Backlog',
  [ROUTES.TEAM.OVERVIEW]: 'Team',
  [ROUTES.TEAM.APOLLO]: 'Apollo',
  [ROUTES.TEAM.QUALITY_ANALYST]: 'Quality Analyst',
  [ROUTES.TEAM.QA_GAP_REGISTER]: 'QA Gap Register',
  [ROUTES.AGENTS]: 'Agents',
  [ROUTES.OBSERVABILITY.HUB]: 'Observability',
  [ROUTES.OBSERVABILITY.LOGS]: 'Logs',
  [ROUTES.OBSERVABILITY.METRICS]: 'Metrics',
  [ROUTES.OBSERVABILITY.ALERTS]: 'Alerts',
  [ROUTES.OBSERVABILITY.ANOMALIES]: 'Anomalies',
  [ROUTES.INFRASTRUCTURE.SERVICES]: 'Services',
  [ROUTES.INFRASTRUCTURE.ARCHITECTURE]: 'Architecture',
  [ROUTES.SOPHIA_QA]: 'Sophia & QA',
};
