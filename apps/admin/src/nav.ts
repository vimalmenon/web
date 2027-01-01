import type { LucideIcon } from 'lucide-react';
import {
  BookMarked,
  BookOpen,
  Bot,
  Briefcase,
  Clapperboard,
  ClipboardList,
  FileText,
  Home,
  LayoutGrid,
  Layers3,
  Library,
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
import { ROUTES } from './routes';

export type NavItem = { text: string; to: string; icon: LucideIcon };
export type NavGroup = { text: string; icon: LucideIcon; to?: string; children: NavItem[] };

export function isStoriesPath(pathname: string) {
  return /^\/stories(?:\/|$)/i.test(pathname);
}

export function buildNav(teamName: string): (NavItem | NavGroup)[] {
  return [
    { text: 'Overview', to: ROUTES.HOME, icon: Home },
    {
      text: 'Work',
      icon: Briefcase,
      to: ROUTES.WORK.STORIES,
      children: [
        { text: 'Epics', to: ROUTES.WORK.EPICS, icon: Layers3 },
        { text: 'Stories', to: ROUTES.WORK.STORIES, icon: ClipboardList },
        { text: 'Burndown', to: ROUTES.WORK.BURNDOWN, icon: TrendingDown },
        { text: 'Improvements', to: ROUTES.WORK.IMPROVEMENTS, icon: TrendingUp },
        { text: 'LLM Config', to: ROUTES.WORK.LLM_CONFIG, icon: Settings },
        { text: 'YouTube Script', to: ROUTES.WORK.YOUTUBE_SCRIPT, icon: Clapperboard },
        { text: 'Blog Script', to: ROUTES.WORK.BLOG_SCRIPT, icon: FileText },
        { text: 'Marketing', to: ROUTES.WORK.MARKETING, icon: Target },
        { text: 'Page Enhancement', to: ROUTES.WORK.PAGE_ENHANCEMENT, icon: Wand2 },
      ],
    },
    {
      text: 'Docs',
      icon: BookOpen,
      to: ROUTES.DOCS.FEATURES,
      children: [
        { text: 'Features', to: ROUTES.DOCS.FEATURES, icon: LayoutGrid },
        { text: 'Wiki', to: ROUTES.DOCS.WIKI, icon: BookMarked },
        { text: 'Knowledge Hub', to: ROUTES.DOCS.KNOWLEDGE_HUB, icon: Library },
      ],
    },
    { text: 'Chat', to: ROUTES.CHAT, icon: MessageSquare },
    { text: 'Stories', to: ROUTES.STORIES.BACKLOG, icon: ClipboardList },
    {
      text: 'Team',
      icon: Users,
      to: ROUTES.TEAM.OVERVIEW,
      children: [
        { text: 'Team Overview', to: ROUTES.TEAM.OVERVIEW, icon: Users },
        { text: 'Apollo', to: ROUTES.TEAM.APOLLO, icon: Bot },
        { text: 'Quality Analyst', to: ROUTES.TEAM.QUALITY_ANALYST, icon: ShieldCheck },
        { text: 'QA Gap Register', to: ROUTES.TEAM.QA_GAP_REGISTER, icon: ShieldCheck },
      ],
    },
    { text: teamName, to: ROUTES.AGENTS, icon: Users },
    {
      text: OBSERVABILITY_HUB.text,
      icon: OBSERVABILITY_HUB.icon,
      to: OBSERVABILITY_HUB.to,
      children: OBSERVABILITY_HUB.children.map(({ text, to, icon }) => ({ text, to, icon })),
    },
    {
      text: 'Infrastructure',
      icon: Server,
      to: ROUTES.INFRASTRUCTURE.SERVICES,
      children: [
        { text: 'Services', to: ROUTES.INFRASTRUCTURE.SERVICES, icon: Server },
        { text: 'Architecture', to: ROUTES.INFRASTRUCTURE.ARCHITECTURE, icon: Network },
      ],
    },
    {
      text: 'Old',
      icon: Library,
      to: ROUTES.SOPHIA_QA,
      children: [{ text: 'Sophia & QA', to: ROUTES.SOPHIA_QA, icon: MessageCircle }],
    },
  ];
}
