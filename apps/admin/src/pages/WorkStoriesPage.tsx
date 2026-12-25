import { BarChart3, CheckCircle2, Layers3, ListChecks, Sparkles, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminPageShell, Badge, Card } from '../components/ui';

interface StoryCategory {
  name: string;
  total: number;
  done: number;
}

const categories: StoryCategory[] = [
  { name: 'Backlog', total: 24, done: 6 },
  { name: 'Grooming', total: 12, done: 3 },
  { name: 'In Progress', total: 9, done: 3 },
  { name: 'QA Review', total: 6, done: 3 },
  { name: 'Done', total: 30, done: 30 },
];

const totalStories = categories.reduce((sum, category) => sum + category.total, 0);
const totalDone = categories.reduce((sum, category) => sum + category.done, 0);
const overallPercent = Math.round((totalDone / totalStories) * 100);
const inFlight = categories.find((category) => category.name === 'In Progress')?.total ?? 0;

function percent(category: StoryCategory): number {
  return Math.round((category.done / category.total) * 100);
}

export default function WorkStoriesPage() {
  return (
    <AdminPageShell
      title="Work Stories"
      description="Category overview of story work with completion percentages and links to the story sub-pages."
      relatedLinks={[
        { to: '/work/stories/burndown', label: 'Burndown' },
        { to: '/work/stories/improvements', label: 'Improvements' },
        { to: '/stories/backlog', label: 'Backlog' },
        { to: '/work/stories/epics', label: 'Epics' },
      ]}
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2">
              <Layers3 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted">Categories</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{categories.length}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <TrendingUp aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted">Overall complete</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{overallPercent}%</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <BarChart3 aria-hidden="true" className="h-5 w-5 shrink-0 text-info" />
              <p className="text-sm text-muted">In flight</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{inFlight}</p>
          </Card>
        </div>

        {/* Category progress */}
        <Card as="section">
          <div className="flex flex-wrap items-center gap-2">
            <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Story Categories</h2>
            <Badge tone="primary">
              {totalDone} of {totalStories} complete
            </Badge>
          </div>

          <div className="mt-4 space-y-4">
            {categories.map((category) => {
              const pct = percent(category);
              return (
                <div key={category.name}>
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words font-medium">{category.name}</span>
                    <span className="ml-auto text-sm text-muted">
                      {category.done}/{category.total}
                    </span>
                    <Badge tone={pct === 100 ? 'success' : pct >= 50 ? 'info' : 'neutral'}>
                      {pct}%
                    </Badge>
                  </div>
                  <div
                    className="mt-1 h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-label={`${category.name} completion`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                  >
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Sub-pages */}
        <Card as="section">
          <div className="flex items-center gap-2">
            <ListChecks aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Sub-pages</h2>
          </div>
          <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
            Drill into the detailed story views: burn-down progress, agent suggestions, the backlog,
            and epic planning.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              {
                icon: TrendingUp,
                title: 'Burndown',
                description: 'Remaining work over time across the active stories.',
                to: '/work/stories/burndown',
              },
              {
                icon: Sparkles,
                title: 'Improvements',
                description: 'Suggestions from Code Analyst, Product Owner, and Oracle.',
                to: '/work/stories/improvements',
              },
            ].map((sub) => {
              const Icon = sub.icon;
              return (
                <Link
                  key={sub.to}
                  to={sub.to}
                  className="group block min-w-0 rounded-lg border border-border bg-surface/40 p-3 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="flex items-start gap-2">
                    <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-medium">{sub.title}</h3>
                      <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                        {sub.description}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
