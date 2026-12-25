import { CheckCircle2, Clock3, Megaphone, Target } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

interface Campaign {
  id: string;
  name: string;
  channel: string;
  status: 'Planned' | 'Active' | 'Completed';
}

const campaigns: Campaign[] = [
  { id: 'mk-1', name: 'Admin console launch', channel: 'Email', status: 'Completed' },
  { id: 'mk-2', name: 'AI team explainer series', channel: 'YouTube', status: 'Active' },
  { id: 'mk-3', name: 'Shared components roundup', channel: 'Blog', status: 'Active' },
  { id: 'mk-4', name: 'Feature page refresh', channel: 'Web', status: 'Planned' },
];

function statusTone(status: Campaign['status']): 'success' | 'info' | 'neutral' {
  if (status === 'Completed') return 'success';
  if (status === 'Active') return 'info';
  return 'neutral';
}

const activeCount = campaigns.filter((campaign) => campaign.status === 'Active').length;
const completedCount = campaigns.filter((campaign) => campaign.status === 'Completed').length;

export default function MarketingPage() {
  return (
    <AdminPageShell
      title="Marketing"
      description="Track marketing campaigns and the channels they run on."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/blog-script', label: 'Blog Script' },
        { to: '/leads', label: 'Leads' },
      ]}
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2">
              <Megaphone aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted">Total campaigns</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{campaigns.length}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="h-5 w-5 shrink-0 text-info" />
              <p className="text-sm text-muted">Active now</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{activeCount}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted">Completed campaigns</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{completedCount}</p>
          </Card>
        </div>

        {/* Campaigns */}
        <Card as="section">
          <div className="flex items-center gap-2">
            <Target aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Campaigns</h2>
          </div>
          <div className="mt-4 space-y-3">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-surface/40 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-medium">{campaign.name}</h3>
                  <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                    {campaign.channel}
                  </p>
                </div>
                <Badge tone={statusTone(campaign.status)}>{campaign.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
