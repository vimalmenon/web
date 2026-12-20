import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  StoriesNav,
} from '../components/ui';
import { useProductOwnerData } from '../context/ProductOwnerDataContext';

export function parseRetroDescription(description: string | null) {
  const metrics: { key: string; value: string }[] = [];
  const wentWell: string[] = [];
  const wentWrong: string[] = [];

  for (const section of (description ?? '').split(/^## /m).slice(1)) {
    const [heading, ...lines] = section.split(/\r?\n/);
    const bullets = lines
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2).trim());

    switch (heading.trim()) {
      case 'Metrics':
        for (const bullet of bullets) {
          const separator = bullet.indexOf(': ');
          if (separator > 0) {
            metrics.push({ key: bullet.slice(0, separator), value: bullet.slice(separator + 2) });
          }
        }
        break;
      case 'What went well':
        wentWell.push(...bullets);
        break;
      case 'What went wrong':
        wentWrong.push(...bullets);
        break;
    }
  }

  return {
    metrics,
    wentWell: wentWell.length === 1 && wentWell[0] === 'no data' ? [] : wentWell,
    wentWrong: wentWrong.length === 1 && wentWrong[0] === 'no data' ? [] : wentWrong,
  };
}

export default function RetroPage() {
  const { backlog, loadingBacklog, error, refreshBacklog } = useProductOwnerData();
  const retroStories = backlog
    .filter((item) => item.labels?.includes('retro:daily'))
    .map((story) => {
      const timestamp = Date.parse(story.created_at ?? '');
      return { story, timestamp: Number.isNaN(timestamp) ? -Infinity : timestamp };
    })
    .sort(
      (a, b) =>
        b.timestamp - a.timestamp ||
        b.story.identifier.localeCompare(a.story.identifier, undefined, { numeric: true })
    );

  return (
    <div className="mx-auto w-full max-w-full">
      <StoriesNav />
      <PageHeader
        title="Retrospective"
        description="Daily retrospectives — what went well and what went wrong per day."
        actions={
          <Button variant="outline" size="sm" onClick={refreshBacklog} disabled={loadingBacklog}>
            <RefreshCw
              aria-hidden
              className={`h-3.5 w-3.5 ${loadingBacklog ? 'animate-spin' : ''}`}
            />
            {loadingBacklog ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {error && (
        <ErrorNote onRetry={refreshBacklog}>Could not reach the product-owner backend.</ErrorNote>
      )}
      {loadingBacklog && retroStories.length === 0 && <Skeleton rows={4} />}
      {!loadingBacklog && !error && retroStories.length === 0 && (
        <EmptyNote>No daily retrospectives yet.</EmptyNote>
      )}
      {retroStories.length > 0 && (
        <ol role="list" className="mt-4 space-y-4">
          {retroStories.map(({ story, timestamp }) => {
            const day =
              /^Retro — (\d{4}-\d{2}-\d{2})$/.exec(story.title)?.[1] ??
              (Number.isFinite(timestamp)
                ? new Date(timestamp).toISOString().slice(0, 10)
                : story.title);
            const { metrics, wentWell, wentWrong } = parseRetroDescription(
              story.description ?? null
            );

            return (
              <Card as="li" key={story.identifier} className="space-y-4">
                <h2 className="break-words text-lg font-semibold">
                  <Link to={`/stories/${story.identifier}`} className="underline">
                    {day}
                  </Link>
                </h2>
                {metrics.length > 0 && (
                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {metrics.map(({ key, value }, index) => (
                      <div key={index} className="flex flex-col rounded-lg bg-surface-muted p-3">
                        <dt className="break-words text-sm text-muted">{key}</dt>
                        <dd className="order-first break-words text-xl font-semibold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {(
                  [
                    ['What went well', wentWell],
                    ['What went wrong', wentWrong],
                  ] as const
                ).map(([heading, bullets]) => (
                  <div key={heading}>
                    <h3 className="break-words text-sm font-semibold">{heading}</h3>
                    {bullets.length > 0 ? (
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                        {bullets.map((bullet, index) => (
                          <li key={index} className="break-words">
                            {bullet}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-muted">Nothing reported.</p>
                    )}
                  </div>
                ))}
              </Card>
            );
          })}
        </ol>
      )}
    </div>
  );
}
