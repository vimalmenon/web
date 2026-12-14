import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Clapperboard,
  ClipboardList,
  Code2,
  FileText,
  MessageCircle,
  PenTool,
  Sparkles,
  Target,
} from 'lucide-react';

export {
  BookOpen,
  Clapperboard,
  ClipboardList,
  Code2,
  FileText,
  MessageCircle,
  PenTool,
  Sparkles,
  Target,
};

/** AI Team tool grouping and routes. */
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

export const AGENT_ROUTES: Record<string, string> = AGENT_TOOLS.reduce<Record<string, string>>(
  (routes, agent) => {
    routes[agent.id] = agent.to;
    return routes;
  },
  { sophia: '/ask' }
);
