import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Briefcase,
  Clapperboard,
  ClipboardList,
  FileText,
  Home,
  Info,
  LayoutGrid,
  Library,
  LineChart,
  MessageCircle,
  MessageSquare,
  Server,
  Network,
  Target,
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
    { text: 'Team', to: '/team', icon: Users },
    { text: 'About', to: '/about', icon: Info },
    { text: 'Sophia & QA', to: '/sophia-qa', icon: MessageCircle },
    { text: teamName, to: '/agents', icon: Users },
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
    { text: 'Analytics', to: '/analytics', icon: LineChart },
    { text: 'Work', to: '/work/stories', icon: Briefcase },
    { text: 'YouTube Script', to: '/work/youtube-script', icon: Clapperboard },
    { text: 'Page Enhancement', to: '/work/page-enhancement', icon: Wand2 },
    { text: 'Blog Script', to: '/work/blog-script', icon: FileText },
    { text: 'Marketing', to: '/work/marketing', icon: Target },
  ];
}
