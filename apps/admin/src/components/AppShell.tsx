import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useMatch } from 'react-router-dom';
import { BellRing, ChevronDown, LogOut, Mail, Menu, TrendingUp, X } from 'lucide-react';
import { buildNav, isStoriesPath } from '../nav';
import type { NavGroup, NavItem as NavItemType } from '../nav';
import { getCognitoEmail } from '../auth/cognito';
import { AI_TEAM_NAME } from '../constants';
import { getWikiArticle } from '../lib/helios';
import { useAuth } from '../context/AuthContext';
import { AlertBadge } from './AlertBadge';
import ConnectionBanner from './ConnectionBanner';
import InstallPromptBanner from './InstallPromptBanner';
import UpdatePromptBanner from './UpdatePromptBanner';
import {
  Breadcrumb,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui';

function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [teamName, setTeamName] = useState(AI_TEAM_NAME);
  const { pathname } = useLocation();
  const { error: authError } = useAuth();
  const isKnowledgeHub = Boolean(useMatch('/knowledge-hub'));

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
  const leaves = navItems.flatMap((item) =>
    'children' in item
      ? item.to
        ? [...item.children, { text: item.text, to: item.to, icon: item.icon }]
        : item.children
      : [item]
  );
  const current =
    leaves.find((item) =>
      item.to === '/'
        ? pathname === '/'
        : pathname.startsWith(item.to) ||
          (item.to === '/stories/backlog' && isStoriesPath(pathname))
    ) ?? leaves[0];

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
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-border bg-surface/95 px-4 py-1 backdrop-blur">
          <button
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden className="h-5 w-5" />
            <span className="sr-only">Open navigation</span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="min-w-0 truncate text-sm font-semibold tracking-tight">{current.text}</p>
            <p className="min-w-0 truncate text-xs text-muted">Admin console</p>
          </div>
          <div className="ml-auto flex min-w-0 max-w-2/3 flex-wrap items-center justify-end gap-1 sm:max-w-none">
            <AlertBadge />
            <ProfileMenu />
          </div>
        </header>

        {authError && (
          <p
            className="border-b border-danger bg-danger/5 px-4 py-2 text-sm text-danger"
            role="alert"
          >
            {authError}
          </p>
        )}

        <InstallPromptBanner />
        <UpdatePromptBanner />
        <ConnectionBanner />

        {isKnowledgeHub ? (
          <div className="mx-auto w-full max-w-full flex-1 px-4 py-6 sm:px-6">
            <div className="mb-4">
              <Breadcrumb items={navItems} />
            </div>
            {children}
          </div>
        ) : (
          <main className="mx-auto w-full max-w-full flex-1 px-4 py-6 sm:px-6">
            <div className="mb-4">
              <Breadcrumb items={navItems} />
            </div>
            {children}
          </main>
        )}
      </div>
    </div>
  );
}

export default AppShell;

function ProfileMenu() {
  const [email, setEmail] = useState('');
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

  const displayEmail = email || 'Account';
  const initial = email.charAt(0).toUpperCase() || '?';

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          aria-label={`Open profile menu for ${displayEmail}`}
          className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-surface-muted hover:text-foreground"
          type="button"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initial}
          </span>
          <span className="hidden max-w-56 truncate sm:inline">{displayEmail}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Profile menu" className="w-72">
        <DropdownMenuLabel>
          <p>Signed in as</p>
          <p className="mt-0.5 min-w-0 truncate text-sm font-semibold text-foreground">
            {displayEmail}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {[
          { to: '/work/messages', label: 'Messages', Icon: Mail },
          { to: '/notifications', label: 'Notifications', Icon: BellRing },
          { to: '/portfolio', label: 'Portfolio', Icon: TrendingUp },
        ].map(({ to, label, Icon }) => (
          <DropdownMenuItem
            key={to}
            asChild
            className="gap-3 text-muted aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-primary aria-[current=page]:focus:bg-primary/10 aria-[current=page]:focus:text-primary"
          >
            <NavLink to={to}>
              <Icon aria-hidden className="h-4 w-4" />
              {label}
            </NavLink>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-3 text-danger focus:bg-danger/10 focus:text-danger"
          onSelect={() => void signOut()}
        >
          <LogOut aria-hidden className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
  navItems: (NavItemType | NavGroup)[];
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

function NavItem({ item, onNavigate }: { item: NavItemType; onNavigate: () => void }) {
  const Icon = item.icon;
  const { pathname } = useLocation();
  const match = useMatch({ path: item.to, end: item.to === '/' });
  const inStories = item.to === '/stories/backlog' && isStoriesPath(pathname);
  return (
    <Link
      to={item.to}
      aria-current={match ? 'page' : inStories ? 'location' : undefined}
      onClick={onNavigate}
      className={[
        'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        match || inStories
          ? 'bg-primary/10 font-semibold text-primary'
          : 'text-muted hover:bg-surface-muted hover:text-foreground',
      ].join(' ')}
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0" />
      {item.text}
    </Link>
  );
}

function NavGroupItem({ entry, onNavigate }: { entry: NavGroup; onNavigate: () => void }) {
  const { pathname } = useLocation();
  const ParentIcon = entry.icon;
  const childActive = entry.children.some((c) => pathname.startsWith(c.to));
  const groupActive = entry.to !== undefined && pathname.startsWith(entry.to);
  const active = childActive || groupActive;
  const [expanded, setExpanded] = useState(active);

  useEffect(() => {
    if (active) setExpanded(true);
  }, [active]);

  const labelClass = [
    'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    active
      ? 'bg-primary/10 font-semibold text-primary'
      : 'text-muted hover:bg-surface-muted hover:text-foreground',
  ].join(' ');

  return (
    <div>
      {entry.to !== undefined ? (
        <div className="flex items-center gap-1">
          <NavLink to={entry.to} onClick={onNavigate} className={`${labelClass} flex-1`}>
            <ParentIcon aria-hidden className="h-4 w-4 shrink-0" />
            {entry.text}
          </NavLink>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={`Toggle ${entry.text} section`}
            className="grid h-11 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
          >
            <ChevronDown
              aria-hidden
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className={`${labelClass} w-full`}
        >
          <ParentIcon aria-hidden className="h-4 w-4 shrink-0" />
          {entry.text}
          <ChevronDown
            aria-hidden
            className={`ml-auto h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      )}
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
      <p className="text-muted">authelia · one_factor</p>
    </div>
  );
}
