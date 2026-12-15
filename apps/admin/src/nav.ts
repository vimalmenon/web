import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Bell,
  CalendarClock,
  Gauge,
  History,
  Home,
  LayoutGrid,
  LineChart,
  MessageCircle,
  Network,
  ScrollText,
  Users,
} from 'lucide-react';

export type NavItem = { text: string; to: string; icon: LucideIcon };
export type NavGroup = { text: string; icon: LucideIcon; to?: string; children: NavItem[] };

export function buildNav(teamName: string): (NavItem | NavGroup)[] {
  return [
    { text: 'Overview', to: '/', icon: Home },
    { text: 'Features', to: '/features', icon: LayoutGrid },
    { text: 'Ask Sophia', to: '/ask', icon: MessageCircle },
    { text: teamName, to: '/agents', icon: Users },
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
        { text: 'Schedules', to: '/schedules', icon: CalendarClock },
      ],
    },
  ];
}
