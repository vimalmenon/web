import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bell,
  Boxes,
  CalendarClock,
  Clapperboard,
  ClipboardList,
  Code2,
  FileText,
  Gauge,
  History,
  LineChart,
  MessageCircle,
  Network,
  PenTool,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';

export { Clapperboard, ClipboardList, Code2, FileText, MessageCircle, PenTool, Sparkles, Target };

export type ObservabilityRoute = {
  id: string;
  text: string;
  to: string;
  icon: LucideIcon;
  description: string;
};

export const OBSERVABILITY_HUB: {
  text: string;
  to: string;
  icon: LucideIcon;
  description: string;
  children: ObservabilityRoute[];
} = {
  text: 'Observability',
  to: '/observability',
  icon: Gauge,
  description: 'Health, metrics, logs and alerts across the Complete Automate cluster.',
  children: [
    {
      id: 'architecture',
      text: 'Architecture',
      to: '/infrastructure/architecture',
      icon: Network,
      description: 'Micro-army services and their health status.',
    },
    {
      id: 'system',
      text: 'System Architecture',
      to: '/system',
      icon: Boxes,
      description: 'Interactive architecture diagram of services, infrastructure and integrations.',
    },
    {
      id: 'anomalies',
      text: 'Anomalies',
      to: '/anomalies',
      icon: Activity,
      description: 'Anomaly detection across logs, restarts and metrics.',
    },
    {
      id: 'release-notes',
      text: 'Release Notes',
      to: '/release-notes',
      icon: History,
      description: 'Recently merged PRs across Complete Automate repos.',
    },
    {
      id: 'logs',
      text: 'Logs',
      to: '/logs',
      icon: ScrollText,
      description: 'Query structured logs across every service.',
    },
    {
      id: 'activity',
      text: 'Activity',
      to: '/activity',
      icon: Users,
      description: 'User and system activity events.',
    },
    {
      id: 'metrics',
      text: 'Metrics',
      to: '/metrics',
      icon: LineChart,
      description: 'Per-service CPU, memory, network and restart metrics.',
    },
    {
      id: 'alerts',
      text: 'Alerts',
      to: '/alerts',
      icon: Bell,
      description: 'Firing Prometheus alerts with ack, mute and snooze.',
    },
    {
      id: 'schedules',
      text: 'Schedules',
      to: '/work/schedules',
      icon: CalendarClock,
      description: 'Scheduled jobs and runs across the cluster.',
    },
  ],
};

/** AI Team tool grouping and routes. */
export const AGENT_TOOLS: readonly {
  id: string;
  text: string;
  to: string;
  icon: LucideIcon;
}[] = [
  { id: 'code-analyst', text: 'Code Analyst (Apollo)', to: '/team/code-analyst', icon: Code2 },
  {
    id: 'product-owner',
    text: 'Product Owner',
    to: '/team/product-owner/overview',
    icon: ClipboardList,
  },
  {
    id: 'quality-analyst',
    text: 'Quality Analyst',
    to: '/stories/qa-review',
    icon: ShieldCheck,
  },
  { id: 'oracle', text: 'Oracle', to: '/team/oracle', icon: Sparkles },
  { id: 'ux-designer', text: 'UX Designer', to: '/ux-designer', icon: PenTool },
  { id: 'qa', text: 'Q&A', to: '/sophia-qa?section=qa', icon: MessageCircle },
  { id: 'blog-writer', text: 'Blog Writer', to: '/agents?tab=blog-writer', icon: FileText },
  {
    id: 'youtube-script',
    text: 'YouTube Script',
    to: '/agents?tab=youtube-script',
    icon: Clapperboard,
  },
  { id: 'marketing', text: 'Marketing', to: '/leads', icon: Target },
  { id: 'seo', text: 'SEO', to: '/team/seo-agent', icon: Search },
  {
    id: 'content-strategist',
    text: 'Content Strategy',
    to: '/content-strategy',
    icon: FileText,
  },
];

export const SCREENSHOT_LIBRARY_LINK = { to: '/screenshots', label: 'Screenshots' } as const;

export const AGENT_ROUTES: Record<string, string> = AGENT_TOOLS.reduce<Record<string, string>>(
  (routes, agent) => {
    routes[agent.id] = agent.to;
    return routes;
  },
  { sophia: '/sophia-qa?section=sophia' }
);

export type AgentTool = (typeof AGENT_TOOLS)[number];

export function agentToolsForAgent(agentId: string): readonly AgentTool[] {
  return AGENT_TOOLS.filter((tool) => tool.id === agentId);
}

export function agentToolLabel(tool: Pick<AgentTool, 'id' | 'text'>): string {
  if (tool.id === 'seo') return 'SEO suggestions';
  if (tool.id === 'content-strategist') return 'Content Strategy suggestions';
  return tool.text;
}
