import type { ScopeChangeLinkedStory } from '../../lib/oracle';
import { Badge, Card, EmptyNote } from '../ui';

export function ScopeChangeLinkedStories({ stories }: { stories: ScopeChangeLinkedStory[] }) {
  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">Linked stories</h3>
        <Badge>{stories.length} linked</Badge>
      </div>
      {stories.length === 0 ? (
        <div className="mt-3">
          <EmptyNote>No linked stories yet.</EmptyNote>
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {stories.map((story) => (
            <li
              key={story.identifier}
              className="min-w-0 rounded border border-border bg-surface-muted/30 p-3"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <a
                  href={story.url || `/stories/${encodeURIComponent(story.identifier)}`}
                  className="min-w-0 break-words font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {story.identifier}
                </a>
                {typeof story.priority === 'number' && <Badge>P{story.priority}</Badge>}
              </div>
              {story.title && (
                <p className="mt-1 break-words text-sm text-foreground">{story.title}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
