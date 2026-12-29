import { Bell, BellRing } from 'lucide-react';
import { Link } from 'react-router-dom';
import { focusRing } from '../lib/focusRing';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui';

export function AlertBadge() {
  return (
    <nav aria-label="Notifications and alerts" className="flex items-center gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to="/notifications"
            aria-label="Your notifications"
            className={`grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground ${focusRing}`}
          >
            <BellRing aria-hidden className="h-5 w-5" />
          </Link>
        </TooltipTrigger>
        <TooltipContent>Your notifications</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to="/alerts"
            aria-label="System alerts"
            className={`grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground ${focusRing}`}
          >
            <Bell aria-hidden className="h-5 w-5" />
          </Link>
        </TooltipTrigger>
        <TooltipContent>System alerts</TooltipContent>
      </Tooltip>
    </nav>
  );
}
