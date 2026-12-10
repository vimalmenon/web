import { ClipboardList, Map, Wand2 } from 'lucide-react';
import { NavLink } from 'react-router-dom';

export function PONav() {
  const tabs = [
    { label: 'Create Story', to: '/product-owner/create', icon: Wand2 },
    { label: 'Backlog', to: '/product-owner/backlog', icon: ClipboardList },
    { label: 'Roadmap', to: '/product-owner/roadmap', icon: Map },
  ];

  return (
    <nav className="mb-4 flex w-full gap-1 rounded-card border border-border bg-surface p-1">
      {tabs.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex-1 min-h-11 rounded px-3 py-2 text-center text-sm font-medium transition-colors ${
              isActive ? 'bg-primary text-primary-foreground' : 'text-muted hover:text-foreground'
            }`
          }
        >
          <span className="inline-flex items-center justify-center gap-2">
            <Icon aria-hidden className="h-4 w-4" />
            {label}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}
