import { CheckCircle2, Clock3, Wand2 } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

interface Enhancement {
  id: string;
  page: string;
  goal: string;
  status: 'Pending' | 'In Progress' | 'Shipped';
}

const enhancements: Enhancement[] = [
  { id: 'pe-1', page: '/team/apollo', goal: 'Remove profile dropdown', status: 'Shipped' },
  {
    id: 'pe-2',
    page: '/work/stories',
    goal: 'Add category progress charts',
    status: 'In Progress',
  },
  { id: 'pe-3', page: '/work/marketing', goal: 'Add campaign filters', status: 'Pending' },
  {
    id: 'pe-4',
    page: '/work/page-enhancement',
    goal: 'Track enhancement history',
    status: 'Pending',
  },
];

function statusTone(status: Enhancement['status']): 'success' | 'info' | 'neutral' {
  if (status === 'Shipped') return 'success';
  if (status === 'In Progress') return 'info';
  return 'neutral';
}

const inProgressCount = enhancements.filter(
  (enhancement) => enhancement.status === 'In Progress'
).length;
const shippedCount = enhancements.filter((enhancement) => enhancement.status === 'Shipped').length;

export default function PageEnhancementPage() {
  return (
    <AdminPageShell
      title="Page Enhancement"
      description="Track enhancement requests across admin pages and their delivery status."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/stories/improvements', label: 'Improvements' },
      ]}
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2">
              <Wand2 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted">Tracked pages</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{enhancements.length}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="h-5 w-5 shrink-0 text-info" />
              <p className="text-sm text-muted">In progress</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{inProgressCount}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted">Shipped enhancements</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{shippedCount}</p>
          </Card>
        </div>

        {/* Enhancements */}
        <Card as="section">
          <div className="flex items-center gap-2">
            <Wand2 aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Enhancements</h2>
          </div>
          <div className="mt-4 space-y-3">
            {enhancements.map((enhancement) => (
              <div
                key={enhancement.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-surface/40 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-mono text-sm font-medium">{enhancement.page}</h3>
                  <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                    {enhancement.goal}
                  </p>
                </div>
                <Badge tone={statusTone(enhancement.status)}>{enhancement.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
