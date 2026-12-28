import { Link } from 'react-router-dom';
import { Code2, ClipboardList, Lightbulb, Sparkles } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

type Source = 'Code Analyst' | 'Product Owner' | 'Oracle';

interface Improvement {
  id: string;
  title: string;
  description: string;
  source: Source;
}

const sourceTone: Record<Source, 'success' | 'primary' | 'info'> = {
  'Code Analyst': 'success',
  'Product Owner': 'primary',
  Oracle: 'info',
};

const improvements: Improvement[] = [
  {
    id: 'ca-1',
    title: 'Raise test coverage on route inventory',
    description:
      'Add regression tests for the route manifest and overlap report so route moves fail fast.',
    source: 'Code Analyst',
  },
  {
    id: 'ca-2',
    title: 'Extract shared progress-bar primitive',
    description:
      'Progress bars are duplicated across pages; consolidate them into a shared ui/* component.',
    source: 'Code Analyst',
  },
  {
    id: 'po-1',
    title: 'Split large stories into smaller deliveries',
    description:
      'Stories spanning more than one page of work should be broken down so each lands in one PR.',
    source: 'Product Owner',
  },
  {
    id: 'po-2',
    title: 'Clarify acceptance criteria for chart pages',
    description:
      'Chart pages need explicit data-source and empty-state acceptance criteria before implementation.',
    source: 'Product Owner',
  },
  {
    id: 'or-1',
    title: 'Prefer shared components over one-off layouts',
    description:
      'New pages should reuse AdminPageShell and Card before introducing bespoke page chrome.',
    source: 'Oracle',
  },
  {
    id: 'or-2',
    title: 'Keep nav reachability a first-class gate',
    description:
      'Every new route must be reachable from an existing nav source and stay in route-inventory.json.',
    source: 'Oracle',
  },
];

const sources: Source[] = ['Code Analyst', 'Product Owner', 'Oracle'];

export default function ImprovementsPage() {
  return (
    <AdminPageShell
      title="Improvements"
      description="Improvement suggestions gathered from the Code Analyst, Product Owner, and Oracle."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/stories/burndown', label: 'Burndown' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      <div className="space-y-6">
        <Card as="section">
          <div className="flex items-center gap-2">
            <Lightbulb aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Suggestions</h2>
            <Badge tone="primary">{improvements.length} open</Badge>
          </div>
          <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
            Suggestions are grouped by the agent that proposed them. Product Ownership reviews and
            turns accepted suggestions into backlog stories.
          </p>
        </Card>

        {sources.map((source) => {
          const Icon =
            source === 'Code Analyst'
              ? Code2
              : source === 'Product Owner'
                ? ClipboardList
                : Sparkles;
          const items = improvements.filter((improvement) => improvement.source === source);
          return (
            <Card as="section" key={source}>
              <div className="flex flex-wrap items-center gap-2">
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                <h2 className="text-lg font-semibold">{source}</h2>
                <Badge tone={sourceTone[source]}>{items.length} suggestion</Badge>
              </div>
              <div className="mt-4 space-y-3">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    to={`/work/stories/improvements/${item.id}`}
                    className="block rounded-lg border border-border bg-surface/40 p-3 hover:bg-surface-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <h3 className="break-words font-medium">{item.title}</h3>
                    <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                      {item.description}
                    </p>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </AdminPageShell>
  );
}
