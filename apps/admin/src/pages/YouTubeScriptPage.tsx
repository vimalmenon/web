import { CheckCircle2, Clapperboard, Clock3, FileText } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

interface ScriptDraft {
  id: string;
  title: string;
  topic: string;
  status: 'Draft' | 'In Review' | 'Ready';
}

const drafts: ScriptDraft[] = [
  {
    id: 'yt-1',
    title: 'Getting started with the admin console',
    topic: 'Onboarding',
    status: 'Ready',
  },
  { id: 'yt-2', title: 'How the AI team routes a story', topic: 'AI Team', status: 'In Review' },
  { id: 'yt-3', title: 'Reading the burndown chart', topic: 'Stories', status: 'Draft' },
  {
    id: 'yt-4',
    title: 'Improving pages with shared components',
    topic: 'Engineering',
    status: 'Draft',
  },
];

function statusTone(status: ScriptDraft['status']): 'success' | 'info' | 'neutral' {
  if (status === 'Ready') return 'success';
  if (status === 'In Review') return 'info';
  return 'neutral';
}

const readyCount = drafts.filter((draft) => draft.status === 'Ready').length;
const reviewCount = drafts.filter((draft) => draft.status === 'In Review').length;

export default function YouTubeScriptPage() {
  return (
    <AdminPageShell
      title="YouTube Script"
      description="Manage YouTube script drafts from outline to presenter-ready copy."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/blog-script', label: 'Blog Script' },
        { to: '/agents?tab=youtube-script', label: 'Script Writer' },
      ]}
    >
      <div className="space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Card>
            <div className="flex items-center gap-2">
              <FileText aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
              <p className="text-sm text-muted">Drafts</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{drafts.length}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <Clock3 aria-hidden="true" className="h-5 w-5 shrink-0 text-info" />
              <p className="text-sm text-muted">In review</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{reviewCount}</p>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-success" />
              <p className="text-sm text-muted">Ready to publish</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{readyCount}</p>
          </Card>
        </div>

        {/* Drafts */}
        <Card as="section">
          <div className="flex items-center gap-2">
            <Clapperboard aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Script Drafts</h2>
          </div>
          <div className="mt-4 space-y-3">
            {drafts.map((draft) => (
              <div
                key={draft.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-surface/40 p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-medium">{draft.title}</h3>
                  <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                    {draft.topic}
                  </p>
                </div>
                <Badge tone={statusTone(draft.status)}>{draft.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
