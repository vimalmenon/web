import { CheckCircle2, Clock3, FileText, PenLine } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';

interface BlogDraft {
  id: string;
  title: string;
  topic: string;
  status: 'Draft' | 'In Review' | 'Published';
}

const drafts: BlogDraft[] = [
  {
    id: 'bl-1',
    title: 'Shipping faster with shared components',
    topic: 'Engineering',
    status: 'Published',
  },
  { id: 'bl-2', title: 'How the AI team reviews stories', topic: 'AI Team', status: 'In Review' },
  { id: 'bl-3', title: 'Reading the burndown chart', topic: 'Stories', status: 'Draft' },
  { id: 'bl-4', title: 'Marketing pages that convert', topic: 'Growth', status: 'Draft' },
];

function statusTone(status: BlogDraft['status']): 'success' | 'info' | 'neutral' {
  if (status === 'Published') return 'success';
  if (status === 'In Review') return 'info';
  return 'neutral';
}

const publishedCount = drafts.filter((draft) => draft.status === 'Published').length;
const reviewCount = drafts.filter((draft) => draft.status === 'In Review').length;

export default function BlogScriptPage() {
  return (
    <AdminPageShell
      title="Blog Script"
      description="Manage blog content scripts from draft to published editorial."
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/work/youtube-script', label: 'YouTube Script' },
        { to: '/agents?tab=blog-writer', label: 'Blog Writer' },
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
              <p className="text-sm text-muted">Published posts</p>
            </div>
            <p className="mt-1 text-2xl font-bold">{publishedCount}</p>
          </Card>
        </div>

        {/* Drafts */}
        <Card as="section">
          <div className="flex items-center gap-2">
            <PenLine aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">Blog Drafts</h2>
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
