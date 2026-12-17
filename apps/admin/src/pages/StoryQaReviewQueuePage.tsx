import { useEffect } from 'react';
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
  StoryRow,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';
import { useStoryFeatures } from '../lib/storyFeatures';

const linkClass = 'inline-flex min-h-11 items-center text-primary underline';

export default function StoryQaReviewQueuePage() {
  const { backlog, loadingBacklog, backlogLoadError, error, refreshBacklog } =
    useProductOwnerData();
  const { featureFor } = useStoryFeatures();

  useEffect(() => {
    void refreshBacklog();
  }, [refreshBacklog]);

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
      {backlogLoadError ? (
        <ErrorNote onRetry={refreshBacklog}>Could not load the backlog.</ErrorNote>
      ) : error ? (
        <ErrorNote onRetry={refreshBacklog}>A Backlog action failed.</ErrorNote>
      ) : null}
      {loadingBacklog && stories.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : stories.length === 0 ? (
        backlogLoadError && backlog.length === 0 ? null : (
          <EmptyNote>No stories are awaiting QA review.</EmptyNote>
        )
      ) : (
        <ul className="space-y-3">
          {stories.map((story) => (
            <Card as="li" key={story.identifier}>
              <StoryRow
                identifier={story.identifier}
                title={story.title}
                state={story.state}
                priority={story.priority}
                labels={story.labels}
                createdBy={story.created_by}
                epic={story.parent}
                category={featureFor(story.identifier)}
                right={
                  <>
                    {story.assignee && <Badge tone="neutral">Assignee: {story.assignee}</Badge>}
                    <div className="flex flex-wrap gap-x-4">
                      <Link
                        to={`/stories/backlog?story=${encodeURIComponent(story.identifier)}`}
                        className={linkClass}
                      >
                        Review in Backlog
                      </Link>
                      <Link
                        to={`/stories/${encodeURIComponent(story.identifier)}`}
                        className={linkClass}
                      >
                        View specs
                      </Link>
                    </div>
                  </>
                }
              />
            </Card>
          ))}
        </ul>
      )}
    </>
  );
}
