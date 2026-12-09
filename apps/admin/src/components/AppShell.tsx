import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Bell,
  Camera,
  ChevronDown,
  Clapperboard,
  ClipboardList,
  FileText,
  Gauge,
  History,
  Home,
  LogOut,
  LineChart,
  Mail,
  Menu,
  MessageCircle,
  Network,
  PanelLeftClose,
  ScrollText,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type NavLink = { text: string; to: string; icon: LucideIcon };
type NavGroup = { text: string; icon: LucideIcon; children: NavLink[] };

const nav: (NavLink | NavGroup)[] = [
  { text: 'Overview', to: '/', icon: Home },
  { text: 'Inbox', to: '/messages', icon: Mail },
  { text: 'Pipeline', to: '/leads', icon: Target },
  { text: 'Portfolio', to: '/portfolio', icon: TrendingUp },
  { text: 'Architecture', to: '/architecture', icon: Network },
  { text: 'Anomalies', to: '/anomalies', icon: Activity },
  { text: 'Ask', to: '/ask', icon: MessageCircle },
  { text: 'Product Owner', to: '/product-owner', icon: ClipboardList },
  { text: 'YouTube Script', to: '/youtube-script', icon: Clapperboard },
  { text: 'Blog Writer', to: '/blog-writer', icon: FileText },
  { text: 'Release Notes', to: '/release-notes', icon: History },
  {
    text: 'Observability',
    icon: Gauge,
    children: [
      { text: 'Logs', to: '/logs', icon: ScrollText },
      { text: 'Metrics', to: '/metrics', icon: LineChart },
    ],
  },
  { text: 'Alerts', to: '/alerts', icon: Bell },
  { text: 'Screenshots', to: '/screenshots', icon: Camera },
];

/**
 * The application chrome, rebuilt in Tailwind.
 *
 * Two things differ from the MUI drawer it replaces, both deliberate:
 *
 * 1. The sidebar is real navigation (`NavLink`), so the current page is marked
 *    with `aria-current="page"` instead of a colour a screen reader cannot see.
 * 2. It is a full-height column, not a 320px drawer pinned under a 40px app bar,
 *    so content never has to guess at a float offset.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { error: authError, signOut } = useAuth();
  // Detail routes (/leads/:id, /messages/:id) are not nav entries, so match by
  // prefix and let them report their parent section rather than defaulting to
  // Overview in the header.
  const leaves = nav.flatMap((item) => ('children' in item ? item.children : [item]));
  const current =
    leaves.find((item) => (item.to === '/' ? pathname === '/' : pathname.startsWith(item.to))) ??
    leaves[0];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <Brand />
        <NavList onNavigate={() => undefined} />
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col border-r border-border bg-surface">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="text-sm font-semibold tracking-tight">Admin</span>
              <button
                className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
                onClick={() => setOpen(false)}
              >
                <X aria-hidden className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-border bg-surface px-4">
          <button
            className="rounded-md p-1.5 text-muted hover:bg-surface-muted hover:text-foreground md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden className="h-5 w-5" />
            <span className="sr-only">Open navigation</span>
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight">{current.text}</h1>
            <p className="truncate text-xs text-muted">completeautomate.com</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs text-muted sm:flex">
              <PanelLeftClose aria-hidden className="h-4 w-4" />
              hello@completeautomate.com
            </span>
            <button
              aria-label="Sign out"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground"
              onClick={() => void signOut()}
              type="button"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Sign out</span>
            </button>
          </div>
        </header>

        {authError && (
          <p
            className="border-b border-danger/30 bg-danger/5 px-4 py-2 text-sm text-danger"
            role="alert"
          >
            {authError}
          </p>
        )}

        <main className="mx-auto w-full max-w-[1700px] flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 border-b border-border px-4 py-4">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
        CA
      </span>
      <div className="leading-tight">
        <p className="text-sm font-semibold">Admin</p>
        <p className="text-[11px] text-muted">Lead desk</p>
      </div>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Sections">
      {nav.map((entry) =>
        'children' in entry ? (
          <NavGroupItem key={entry.text} entry={entry} onNavigate={onNavigate} />
        ) : (
          <NavItem key={entry.to} item={entry} onNavigate={onNavigate} />
        )
      )}
    </nav>
  );
}

function NavItem({ item, onNavigate }: { item: NavLink; onNavigate: () => void }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
          isActive
            ? 'bg-primary/10 font-semibold text-primary'
            : 'text-muted hover:bg-surface-muted hover:text-foreground',
        ].join(' ')
      }
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0" />
      {item.text}
    </NavLink>
  );
}

function NavGroupItem({ entry, onNavigate }: { entry: NavGroup; onNavigate: () => void }) {
  const { pathname } = useLocation();
  const ParentIcon = entry.icon;
  const childActive = entry.children.some((c) => pathname.startsWith(c.to));
  const [expanded, setExpanded] = useState(childActive);

  useEffect(() => {
    if (childActive) setExpanded(true);
  }, [childActive]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className={[
          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
          childActive
            ? 'bg-primary/10 font-semibold text-primary'
            : 'text-muted hover:bg-surface-muted hover:text-foreground',
        ].join(' ')}
      >
        <ParentIcon aria-hidden className="h-4 w-4 shrink-0" />
        {entry.text}
        <ChevronDown
          aria-hidden
          className={`ml-auto h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
      {expanded && (
        <div className="mt-1 space-y-1 pl-3">
          {entry.children.map((child) => (
            <NavItem key={child.to} item={child} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

function SidebarFooter() {
  return (
    <div className="border-t border-border px-4 py-3 text-[11px] leading-relaxed text-muted">
      <p>Olympus k3s cluster</p>
      <p className="text-muted/80">authelia · one_factor</p>
    </div>
  );
}
