import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Clapperboard,
  ClipboardList,
  FileText,
  Home,
  Info,
  LayoutGrid,
  Layers3,
  Library,
  LineChart,
  MessageCircle,
  MessageSquare,
  Server,
  Network,
  Settings,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  Wand2,
} from 'lucide-react';
import { OBSERVABILITY_HUB } from './nav/hubs';

export type NavItem = { text: string; to: string; icon: LucideIcon };
export type NavGroup = { text: string; icon: LucideIcon; to?: string; children: NavItem[] };

export function isStoriesPath(pathname: string) {
  return /^\/stories(?:\/|$)/i.test(pathname);
}

export function buildNav(teamName: string): (NavItem | NavGroup)[] {
  return [
    { text: 'Overview', to: '/', icon: Home },
    { text: 'Chat', to: '/chat', icon: MessageSquare },
    { text: 'Stories', to: '/stories/backlog', icon: ClipboardList },
    { text: 'Features', to: '/features', icon: LayoutGrid },
    { text: 'Wiki', to: '/wiki', icon: BookOpen },
    { text: 'Knowledge Hub', to: '/knowledge-hub', icon: Library },
    {
      text: 'Team',
      icon: Users,
      to: '/team',
      children: [
        { text: 'Team Overview', to: '/team', icon: Users },
        { text: 'Apollo', to: '/team/apollo', icon: Bot },
        { text: 'Quality Analyst', to: '/team/quality-analyst', icon: ShieldCheck },
        { text: 'QA Gap Register', to: '/team/quality-analyst/gaps', icon: ShieldCheck },
      ],
    },
    {
      text: teamName,
      to: '/agents',
      icon: Users,
      children: [
        { text: teamName, to: '/agents', icon: Users },
        { text: 'Org Chart (Test)', to: '/org-chart-test', icon: Network },
      ],
    },
    {
      text: OBSERVABILITY_HUB.text,
      icon: OBSERVABILITY_HUB.icon,
      to: OBSERVABILITY_HUB.to,
      children: OBSERVABILITY_HUB.children.map(({ text, to, icon }) => ({ text, to, icon })),
    },
    {
      text: 'Infrastructure',
      icon: Server,
      to: '/infrastructure/services',
      children: [
        { text: 'Services', to: '/infrastructure/services', icon: Server },
        { text: 'Architecture', to: '/infrastructure/architecture', icon: Network },
      ],
    },
    {
      text: 'Work',
      icon: Briefcase,
      to: '/work/stories',
      children: [
        { text: 'Epics', to: '/work/epics', icon: Layers3 },
        { text: 'Stories', to: '/work/stories', icon: ClipboardList },
        { text: 'Burndown', to: '/work/stories/burndown', icon: TrendingDown },
        { text: 'Improvements', to: '/work/improvements', icon: TrendingUp },
        { text: 'LLM Config', to: '/work/llm-config', icon: Settings },
        { text: 'YouTube Script', to: '/work/youtube-script', icon: Clapperboard },
        { text: 'Blog Script', to: '/work/blog-script', icon: FileText },
        { text: 'Marketing', to: '/work/marketing', icon: Target },
        { text: 'Page Enhancement', to: '/work/page-enhancement', icon: Wand2 },
      ],
    },
    {
      text: 'Old',
      icon: Library,
      to: '/about',
      children: [
        { text: 'About', to: '/about', icon: Info },
        { text: 'Analytics', to: '/analytics', icon: LineChart },
        { text: 'Sophia & QA', to: '/sophia-qa', icon: MessageCircle },
      ],
    },
  ];
}
