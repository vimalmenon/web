import { Link } from 'react-router-dom';
import type { Tone } from './index';
import { Card } from './index';

export interface KpiItem {
  label: string;
  value: string;
  detail?: string;
  tone?: Tone;
  to?: string;
}

const toneDotClasses: Record<Tone, string> = {
  neutral: 'bg-muted',
  primary: 'bg-primary',
  info: 'bg-accent',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

export function KpiStrip({ items }: { items: KpiItem[] }) {
  if (items.length === 0) return null;

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => {
        const content = (
          <>
            <div className="flex items-center gap-1.5 text-[11px] text-muted">
              {item.tone && (
                <span
                  aria-hidden
                  className={`h-1.5 w-1.5 rounded-full ${toneDotClasses[item.tone]}`}
                />
              )}
              <span className="min-w-0 break-words">{item.label}</span>
            </div>
            <div className="break-words text-lg font-semibold text-foreground">{item.value}</div>
            {item.detail && <div className="break-words text-[11px] text-muted">{item.detail}</div>}
          </>
        );

        return (
          <li key={item.label} className="min-w-0">
            <Card className="p-3">
              {item.to ? (
                <Link
                  to={item.to}
                  className="flex min-h-11 flex-col justify-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  {content}
                </Link>
              ) : (
                content
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
