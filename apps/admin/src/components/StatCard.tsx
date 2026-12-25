import { Badge } from './ui';

export type StatCardProps = {
  title: string;
  value: string;
  interval: string;
  trend: 'up' | 'down' | 'neutral';
  data: number[];
};

/** Inline SVG sparkline. This replaced a chart-library sparkline that cost a
 *  large dependency for one 80x32 line per card. */
function Sparkline({ data, trend }: { data: number[]; trend: StatCardProps['trend'] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const width = 100;
  const height = 32;
  const step = width / (data.length - 1);
  const y = (value: number) => height - ((value - min) / span) * height;

  const line = data
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)} ${y(v).toFixed(1)}`)
    .join(' ');
  const area = `${line} L${width} ${height} L0 ${height} Z`;
  const stroke =
    trend === 'up'
      ? 'var(--color-success)'
      : trend === 'down'
        ? 'var(--color-danger)'
        : 'var(--color-muted)';

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-full sm:h-9"
      preserveAspectRatio="none"
    >
      <path d={area} fill={stroke} opacity="0.12" />
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export default function StatCard({ title, value, interval, trend, data }: StatCardProps) {
  const trendLabel = { up: '+25%', down: '-25%', neutral: '+5%' }[trend];
  const tone = { up: 'success', down: 'danger', neutral: 'neutral' } as const;

  return (
    <div className="flex h-full flex-col gap-2 rounded-card border border-border bg-surface p-3 sm:p-4 md:gap-3 lg:p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-3">
        <p className="text-2xl font-bold leading-none tracking-tight">{value}</p>
        <Badge tone={tone[trend]}>{trendLabel}</Badge>
      </div>
      <p className="text-xs text-muted">{interval}</p>
      <div className="mt-auto pt-2">
        <Sparkline data={data} trend={trend} />
      </div>
    </div>
  );
}
