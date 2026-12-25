import { CalendarDays, CheckCircle2, Flame, TrendingDown } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

const CHART_WIDTH = 520;
const CHART_HEIGHT = 260;
const PLOT = { left: 48, right: 500, top: 24, bottom: 224 };
const TOTAL = 40;
const IDEAL = [40, 36, 32, 28, 24, 20, 16, 12, 8, 4, 0];
const ACTUAL = [40, 38, 35, 33, 30, 26, 21, 17, 12, 8, 3];
const SPRINT_DAYS = 10;

function xAt(index: number): number {
  const span = PLOT.right - PLOT.left;
  return PLOT.left + (index / (IDEAL.length - 1)) * span;
}

function yAt(value: number): number {
  const span = PLOT.bottom - PLOT.top;
  return PLOT.top + (1 - value / TOTAL) * span;
}

function points(values: number[]): string {
  return values.map((value, index) => `${xAt(index)},${yAt(value)}`).join(' ');
}

const remainingToday = ACTUAL[ACTUAL.length - 1];

export default function BurndownPage() {
  return (
    <AdminPageShell
      title="Burndown"
      description="Remaining work over time across the active stories for the current sprint."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/stories/improvements', label: 'Improvements' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted">Sprint length</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{SPRINT_DAYS} days</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <Flame aria-hidden="true" className="h-5 w-5 shrink-0 text-warning" />
              <p className="text-sm text-muted">Starting work</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{TOTAL} stories</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted">Remaining today</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{remainingToday} stories</p>
          </Card>
        </div>

        {/* Chart */}
        <Card as="section">
          <div className="flex flex-wrap items-center gap-2">
            <TrendingDown aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Burndown Chart</h2>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <span aria-hidden="true" className="h-0.5 w-4 rounded bg-primary" />
                Ideal
              </span>
              <span className="flex items-center gap-1.5 text-sm text-muted">
                <span
                  aria-hidden="true"
                  className="h-0.5 w-4 rounded border-t-2 border-dashed border-accent"
                />
                Actual
              </span>
            </div>
          </div>

          <figure
            role="img"
            aria-label="Burndown chart showing ideal and actual remaining work over the sprint"
            className="mt-4 min-w-0"
          >
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              className="h-auto w-full"
              aria-hidden="true"
            >
              {/* Grid lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = PLOT.top + ratio * (PLOT.bottom - PLOT.top);
                const label = Math.round(TOTAL * (1 - ratio));
                return (
                  <g key={ratio}>
                    <line
                      x1={PLOT.left}
                      x2={PLOT.right}
                      y1={y}
                      y2={y}
                      className="stroke-muted"
                      strokeWidth={1}
                    />
                    <text
                      x={PLOT.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-muted text-[10px]"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}

              {/* Ideal line */}
              <polyline
                points={points(IDEAL)}
                fill="none"
                className="stroke-primary"
                strokeWidth={2}
              />
              {/* Actual line */}
              <polyline
                points={points(ACTUAL)}
                fill="none"
                className="stroke-accent"
                strokeWidth={2}
                strokeDasharray="6 4"
              />

              {/* X-axis labels */}
              {[0, 5, 10].map((index) => (
                <text
                  key={index}
                  x={xAt(index)}
                  y={PLOT.bottom + 20}
                  textAnchor="middle"
                  className="fill-muted text-[10px]"
                >
                  Day {index + 1}
                </text>
              ))}
            </svg>
          </figure>

          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone="info">{TOTAL} stories at start</Badge>
            <Badge tone={remainingToday > 0 ? 'warning' : 'success'}>
              {remainingToday} remaining
            </Badge>
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
