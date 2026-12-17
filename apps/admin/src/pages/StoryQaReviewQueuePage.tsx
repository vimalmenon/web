import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { PRIORITY_TONE, STATE_TONE, priorityLabel } from '../lib/po';

const linkClass = 'inline-flex min-h-11 items-center text-primary underline';

export default function StoryQaReviewQueuePage() {
  const { backlog, loadingBacklog, error, refreshBacklog } = useProductOwnerData();
  const stories = backlog
    .filter((story) => story.state === 'In Review')
    .sort(
      (a, b) =>
        (a.priority || Infinity) - (b.priority || Infinity) ||
        a.identifier.localeCompare(b.identifier)
    );

  return (
    <>
      <StoriesNav />
      <PageHeader
        title="QA Review"
        description="Stories in In Review awaiting Quality Analyst sign-off."
        actions={
          <Button
            className="min-h-11!"
            aria-busy={loadingBacklog}
            disabled={loadingBacklog}
            onClick={refreshBacklog}
          >
            Refresh
          </Button>
        }
      />
      {error ? (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      ) : loadingBacklog && backlog.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : stories.length === 0 ? (
        <EmptyNote>No stories are awaiting QA review.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {stories.map((story) => (
            <Card
              as="li"
              key={story.identifier}
              className="flex flex-col gap-2 sm:flex-row sm:justify-between"
            >
              <div className="min-w-0 space-y-2 break-words">
                <h3 className="font-semibold">
                  {story.identifier}: {story.title}
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Badge tone={STATE_TONE['In Review']} size="md">
                    In Review
                  </Badge>
                  <Badge tone={PRIORITY_TONE[story.priority ?? 0]} size="md">
                    {priorityLabel(story.priority)}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                  {story.parent && <p>Main story: {story.parent}</p>}
                  {story.created_by && <p>Created by: {story.created_by}</p>}
                  {story.assignee && <p>Assignee: {story.assignee}</p>}
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-x-4">
                <Link to="/stories/backlog" className={linkClass}>
                  Review in Backlog
                </Link>
                <Link to={`/stories/${encodeURIComponent(story.identifier)}`} className={linkClass}>
                  View specs
                </Link>
              </div>
            </Card>
          ))}
        </ul>
      )}
    </>
  );
}
