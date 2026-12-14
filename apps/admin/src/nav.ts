import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bell,
  BookOpen,
  Clapperboard,
  ClipboardList,
  Code2,
  FileText,
  Gauge,
  History,
  Home,
  LayoutGrid,
  LineChart,
  MessageCircle,
  Network,
  PenTool,
  ScrollText,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';

export type NavItem = { text: string; to: string; icon: LucideIcon };
export type NavGroup = { text: string; icon: LucideIcon; to?: string; children: NavItem[] };

/** Agent tool routes — single source of truth for agent id -> { text, route }. */
export const AGENT_TOOLS: readonly {
  id: string;
  text: string;
  to: string;
  icon: LucideIcon;
}[] = [
  { id: 'code-analyst', text: 'Code Analyst', to: '/code-analyst', icon: Code2 },
  { id: 'product-owner', text: 'Product Owner', to: '/product-owner/create', icon: ClipboardList },
  { id: 'oracle', text: 'Oracle', to: '/oracle', icon: Sparkles },
  { id: 'ux-designer', text: 'UX Designer', to: '/screenshots', icon: PenTool },
  { id: 'qa', text: 'Q&A', to: '/qa', icon: MessageCircle },
  { id: 'wiki', text: 'Wiki', to: '/wiki', icon: BookOpen },
  { id: 'blog-writer', text: 'Blog Writer', to: '/blog-writer', icon: FileText },
  { id: 'youtube-script', text: 'YouTube Script', to: '/youtube-script', icon: Clapperboard },
  { id: 'marketing', text: 'Marketing', to: '/leads', icon: Target },
];

/** Maps an agent id (from lib/agents.ts AGENTS) to its tool route, for the /agents directory. */
export const AGENT_ROUTES: Record<string, string> = AGENT_TOOLS.reduce<Record<string, string>>(
  (routes, agent) => {
    routes[agent.id] = agent.to;
    return routes;
  },
  { sophia: '/ask' }
);

export function buildNav(teamName: string): (NavItem | NavGroup)[] {
  return [
    { text: 'Overview', to: '/', icon: Home },
    { text: 'Features', to: '/features', icon: LayoutGrid },
    { text: 'Ask Sophia', to: '/ask', icon: MessageCircle },
    {
      text: teamName,
      icon: Users,
      to: '/agents',
      children: [
        { text: 'Org chart', to: '/agents/org-chart', icon: Network },
        ...AGENT_TOOLS.map(({ text, to, icon }) => ({ text, to, icon })),
      ],
    },
    {
      text: 'Observability',
      icon: Gauge,
      children: [
        { text: 'Architecture', to: '/architecture', icon: Network },
        { text: 'Anomalies', to: '/anomalies', icon: Activity },
        { text: 'Release Notes', to: '/release-notes', icon: History },
        { text: 'Logs', to: '/logs', icon: ScrollText },
        { text: 'Activity', to: '/activity', icon: Activity },
        { text: 'Metrics', to: '/metrics', icon: LineChart },
        { text: 'Alerts', to: '/alerts', icon: Bell },
      ],
    },
  ];
}
