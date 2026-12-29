import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation, useMatch } from 'react-router-dom';
import { BellRing, LogOut, Mail, Menu, TrendingUp, X } from 'lucide-react';
import { buildNav, isStoriesPath } from '../nav';
import { AI_TEAM_NAME } from '../constants';
import { focusRing } from '../lib/focusRing';
import { useActiveProfile } from '../lib/activeProfile';
import { getWikiArticle } from '../lib/helios';
import { useAuth } from '../context/AuthContext';
import { AlertBadge } from './AlertBadge';
import ConnectionBanner from './ConnectionBanner';
import InstallPromptBanner from './InstallPromptBanner';
import { Brand, NavGroupItem, NavItem, SidebarFooter } from './AppShellChrome';
import type { NavGroup, NavItem as NavItemType } from '../nav';
import UpdatePromptBanner from './UpdatePromptBanner';
import { getCognitoEmail } from '../auth/cognito';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  ErrorNote,
} from './ui';
import { Breadcrumbs } from './Breadcrumbs';

function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [teamName, setTeamName] = useState(AI_TEAM_NAME);
  const { pathname } = useLocation();
  const { error: authError } = useAuth();
  const { error: profileError, fallbackNotice, reload } = useActiveProfile();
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
  const navBreadcrumb = useMemo(() => {
    const home = { label: 'Home', to: '/' };
    if (pathname === '/') return [home];
    for (const item of navItems) {
      if ('children' in item) {
        const child = item.children.find(
          (entry) => entry.to !== '/' && pathname.startsWith(entry.to)
        );
        if (child) {
          return [home, { label: item.text, to: item.to }, { label: child.text, to: child.to }];
        }
        if (item.to && pathname.startsWith(item.to)) {
          return [home, { label: item.text, to: item.to }];
        }
      } else if (
        item.to !== '/' &&
        (pathname.startsWith(item.to) ||
          (item.to === '/stories/backlog' && isStoriesPath(pathname)))
      ) {
        return [home, { label: item.text, to: item.to }];
      }
    }
    return [home];
  }, [navItems, pathname]);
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
          <Button
            variant="unstyled"
            fullWidth
            ariaLabel="Close navigation"
            className="absolute inset-0 h-full w-full rounded-none hover:bg-foreground/40"
            onClick={() => setOpen(false)}
          >
            <span aria-hidden="true" />
          </Button>
          <aside className="relative flex h-full w-64 flex-col border-r border-border bg-surface">
            <div className="flex h-14 items-center border-b border-border pr-2">
              <Brand mobile />
              <Button
                iconOnly
                variant="ghost"
                fullWidth={false}
                ariaLabel="Close"
                className="h-11 w-11 px-0"
                onClick={() => setOpen(false)}
              >
                <X aria-hidden className="h-4 w-4" />
              </Button>
            </div>
            <NavList navItems={navItems} onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-border bg-surface/95 px-4 py-1 backdrop-blur">
          <Button
            iconOnly
            variant="ghost"
            fullWidth={false}
            ariaLabel="Open navigation"
            className="h-11 w-11 shrink-0 px-0 md:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu aria-hidden className="h-5 w-5" />
          </Button>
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

        {profileError && (
          <div className="border-b border-danger bg-danger/5 px-4 py-2">
            <ErrorNote onRetry={() => void reload()}>
              <span>{profileError}</span> <span>Using the default profile.</span>
            </ErrorNote>
          </div>
        )}
        {fallbackNotice && (
          <p
            role="status"
            className="border-b border-warning bg-warning/5 px-4 py-2 text-sm text-warning"
          >
            {fallbackNotice}
          </p>
        )}

        <InstallPromptBanner />
        <UpdatePromptBanner />
        <ConnectionBanner />

        {isKnowledgeHub ? (
          <div className="mx-auto w-full max-w-full flex-1 px-4 py-6 sm:px-6">
            <div className="mb-4">
              <Breadcrumbs fallbackTrail={navBreadcrumb} />
            </div>
            {children}
          </div>
        ) : (
          <main className="mx-auto w-full max-w-full flex-1 px-4 py-6 sm:px-6">
            <div className="mb-4">
              <Breadcrumbs fallbackTrail={navBreadcrumb} />
            </div>
            {children}
          </main>
        )}
      </div>
    </div>
  );
}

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
        <Button
          variant="unstyled"
          fullWidth={false}
          ariaLabel={`Open profile menu for ${displayEmail}`}
          className="flex min-h-11 items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-surface-muted hover:text-foreground"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initial}
          </span>
          <span className="hidden max-w-56 truncate sm:inline">{displayEmail}</span>
        </Button>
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
            <NavLink to={to} className={`gap-3 ${focusRing}`}>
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

export default AppShell;
