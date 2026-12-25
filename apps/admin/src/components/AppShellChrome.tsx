import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useMatch } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { isStoriesPath } from '../nav';
import type { NavGroup, NavItem as NavItemType } from '../nav';
import { Button } from './ui';

export function Brand({ mobile = false }: { mobile?: boolean }) {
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
        <p className="min-w-0 truncate text-xs text-muted">Admin console</p>
      </div>
    </div>
  );
}

export function NavItem({ item, onNavigate }: { item: NavItemType; onNavigate: () => void }) {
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

export function NavGroupItem({ entry, onNavigate }: { entry: NavGroup; onNavigate: () => void }) {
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
          <Button
            iconOnly
            variant="unstyled"
            fullWidth={false}
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            ariaLabel={`Toggle ${entry.text} section`}
            className="shrink-0"
          >
            <ChevronDown
              aria-hidden
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>
      ) : (
        <Button
          variant="unstyled"
          fullWidth
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className={labelClass}
        >
          <ParentIcon aria-hidden className="h-4 w-4 shrink-0" />
          {entry.text}
          <ChevronDown
            aria-hidden
            className={`ml-auto h-4 w-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </Button>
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

export function SidebarFooter() {
  return (
    <div className="border-t border-border px-4 py-3 text-xs leading-relaxed text-muted">
      <p>Olympus k3s cluster</p>
      <p className="text-muted">authelia · one_factor</p>
    </div>
  );
}
