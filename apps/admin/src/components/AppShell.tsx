import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  Bell,
  BellRing,
  BookOpen,
  Building2,
  Code2,
  ChevronDown,
  Clapperboard,
  ClipboardList,
  FileText,
  Gauge,
  History,
  Home,
  LayoutGrid,
  LineChart,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Network,
  PenTool,
  ScrollText,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { getCognitoEmail } from '../auth/cognito';
import { AI_TEAM_NAME } from '../constants';
import { getWikiArticle } from '../lib/helios';
import { useAuth } from '../context/AuthContext';
import ConnectionBanner from './ConnectionBanner';
import InstallPromptBanner from './InstallPromptBanner';
import UpdatePromptBanner from './UpdatePromptBanner';

type NavLink = { text: string; to: string; icon: LucideIcon };
type NavGroup = { text: string; icon: LucideIcon; children: NavLink[] };

function buildNav(teamName: string): (NavLink | NavGroup)[] {
  return [
    { text: 'Overview', to: '/', icon: Home },
    { text: teamName, to: '/agents', icon: Users },
    { text: 'Features', to: '/features', icon: LayoutGrid },
    { text: 'Ask Sophia', to: '/ask', icon: MessageCircle },
    {
      text: 'Agent tools',
      icon: Building2,
      children: [
        { text: 'Code Analyst', to: '/code-analyst', icon: Code2 },
        { text: 'Product Owner', to: '/product-owner/create', icon: ClipboardList },
        { text: 'Oracle', to: '/oracle', icon: Sparkles },
        { text: 'UX Designer', to: '/screenshots', icon: PenTool },
        { text: 'Q&A', to: '/qa', icon: MessageCircle },
        { text: 'Wiki', to: '/wiki', icon: BookOpen },
        { text: 'Blog Writer', to: '/blog-writer', icon: FileText },
        { text: 'YouTube Script', to: '/youtube-script', icon: Clapperboard },
        { text: 'Marketing', to: '/leads', icon: Target },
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

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [teamName, setTeamName] = useState(AI_TEAM_NAME);
  const { pathname } = useLocation();
  const { error: authError } = useAuth();

  useEffect(() => {
    let active = true;
    getWikiArticle('ai-team')
      .then((article) => {
        if (active && article.title) setTeamName(article.title);
      })
      .catch(() => {
        /* keep the fallback constant */
      });
    return () => {
      active = false;
    };
  }, []);

  const navItems = useMemo(() => buildNav(teamName), [teamName]);
  const leaves = navItems.flatMap((item) => ('children' in item ? item.children : [item]));
  const current =
    leaves.find((item) => (item.to === '/' ? pathname === '/' : pathname.startsWith(item.to))) ??
    leaves[0];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <Brand />
        <NavList navItems={navItems} onNavigate={() => undefined} />
        <SidebarFooter />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <aside className="relative flex h-full w-64 flex-col border-r border-border bg-surface">
            <div className="flex h-14 items-center border-b border-border pr-2">
              <Brand mobile />
              <button
                className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground"
                onClick={() => setOpen(false)}
              >
                <X aria-hidden className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <NavList navItems={navItems} onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur">
          <button
            className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden className="h-5 w-5" />
            <span className="sr-only">Open navigation</span>
          </button>
          <div className="min-w-0">
            <h1 className="min-w-0 truncate text-sm font-semibold tracking-tight">
              {current.text}
            </h1>
            <p className="min-w-0 truncate text-xs text-muted">Admin console</p>
          </div>
          <div className="ml-auto">
            <ProfileMenu />
          </div>
        </header>

        <InstallPromptBanner />
        <UpdatePromptBanner />
        <ConnectionBanner />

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

function ProfileMenu() {
  const [email, setEmail] = useState('');
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { signOut } = useAuth();

  useEffect(() => {
    let active = true;

    void getCognitoEmail().then((value) => {
      if (active) setEmail(value ?? '');
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const displayEmail = email || 'Account';
  const initial = email.charAt(0).toUpperCase() || '?';

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={buttonRef}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Open profile menu for ${displayEmail}`}
        className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-surface-muted hover:text-foreground"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initial}
        </span>
        <span className="hidden max-w-56 truncate sm:inline">{displayEmail}</span>
      </button>

      {open && (
        <div
          aria-label="Profile menu"
          className="absolute right-0 z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-card border border-border bg-surface shadow-lg"
          role="menu"
        >
          <div className="border-b border-border px-3 py-3">
            <p className="text-xs font-medium text-muted">Signed in as</p>
            <p className="min-w-0 mt-0.5 truncate text-sm font-semibold text-foreground">
              {displayEmail}
            </p>
          </div>
          <div className="p-1">
            <NavLink
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-muted hover:bg-surface-muted hover:text-foreground'
                }`
              }
              onClick={() => setOpen(false)}
              role="menuitem"
              to="/messages"
            >
              <Mail aria-hidden className="h-4 w-4" />
              Messages
            </NavLink>
            <NavLink
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-muted hover:bg-surface-muted hover:text-foreground'
                }`
              }
              onClick={() => setOpen(false)}
              role="menuitem"
              to="/notifications"
            >
              <BellRing aria-hidden className="h-4 w-4" />
              Notifications
            </NavLink>
            <NavLink
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-muted hover:bg-surface-muted hover:text-foreground'
                }`
              }
              onClick={() => setOpen(false)}
              role="menuitem"
              to="/portfolio"
            >
              <TrendingUp aria-hidden className="h-4 w-4" />
              Portfolio
            </NavLink>
          </div>
          <div className="border-t border-border p-1">
            <button
              className="flex min-h-11 w-full items-center gap-3 rounded px-3 py-2 text-sm text-danger hover:bg-danger/10"
              onClick={() => {
                setOpen(false);
                void signOut();
              }}
              role="menuitem"
              type="button"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Brand({ mobile = false }: { mobile?: boolean }) {
  return (
    <div
      className={`flex h-14 items-center gap-3 px-4 ${
        mobile ? 'min-w-0 flex-1' : 'border-b border-border'
      }`}
    >
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
        CA
      </span>
      <div className="min-w-0 leading-tight">
        <p className="min-w-0 truncate text-sm font-semibold">Complete Automate</p>
        <p className="min-w-0 truncate text-[11px] text-muted">Admin console</p>
      </div>
    </div>
  );
}

function NavList({
  navItems,
  onNavigate,
}: {
  navItems: (NavLink | NavGroup)[];
  onNavigate: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Sections">
      {navItems.map((entry) =>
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
          'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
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
          'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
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
