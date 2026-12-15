import { Bell, BellRing } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AlertBadge() {
  return (
    <nav aria-label="Notifications and alerts" className="flex items-center gap-1">
      <Link
        to="/notifications"
        aria-label="Your notifications"
        title="Your notifications"
        className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground"
      >
        <BellRing aria-hidden className="h-5 w-5" />
      </Link>
      <Link
        to="/alerts"
        aria-label="System alerts"
        title="System alerts"
        className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground"
      >
        <Bell aria-hidden className="h-5 w-5" />
      </Link>
    </nav>
  );
}
