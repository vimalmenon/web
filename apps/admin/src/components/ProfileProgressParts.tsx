import { isAbsoluteHttpUrl } from '../lib/qa';
import type {
  ProfileProgressAnswer,
  ProfileProgressCitation,
  ProfileProgressCounts,
  ProfileProgressFeedItem,
} from '../lib/oracle';
import { Badge } from './ui';

type ProgressStory = ProfileProgressFeedItem['blocked'][number] &
  Pick<ProfileProgressFeedItem['next'][number], 'priority'>;

export function ProgressLink({ url, text }: { url?: string; text: string }) {
  if (!url || !isAbsoluteHttpUrl(url)) return <span>{text}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 max-w-full min-w-0 items-center rounded text-primary underline break-words wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {text}
    </a>
  );
}

export function Counts({ counts }: { counts: ProfileProgressCounts }) {
  return (
    <div className="space-y-1">
      <p className="font-medium">
        {counts.done}/{counts.total} done
      </p>
      {counts.features.length > 0 && (
        <ul className="space-y-1">
          {counts.features.map(({ feature, done, total }) => (
            <li key={feature}>
              {feature} {done}/{total} done
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Stories({
  title,
  items,
  empty,
}: {
  title: string;
  items: ProgressStory[];
  empty: string;
}) {
  return (
    <div className="space-y-1">
      <h4 className="font-medium">{title}</h4>
      {items.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map(({ identifier, title, state, url, blocked_by, priority }) => (
            <li key={identifier} className="min-w-0 break-words wrap-anywhere">
              <ProgressLink url={url} text={identifier} /> {title}
              <div className="text-muted">
                {state}
                {priority != null && ` · Priority ${priority}`}
                {blocked_by && blocked_by.length > 0 && ` · Blocked by ${blocked_by.join(', ')}`}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Citations({ items }: { items: ProfileProgressCitation[] }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="font-medium">Citations</p>
      <ul className="space-y-1">
        {items.map(({ kind, identifier, title, url }, index) => (
          <li key={index} className="min-w-0 break-words wrap-anywhere">
            <Badge>{kind}</Badge>{' '}
            <ProgressLink
              url={url}
              text={[identifier, title].filter(Boolean).join(' ') || url || kind}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ChatAnswer({ answer }: { answer: ProfileProgressAnswer }) {
  return (
    <>
      <p className="whitespace-pre-wrap break-words wrap-anywhere">{answer.answer}</p>
      {(!answer.grounded || answer.rollup_stale) && (
        <div className="flex flex-wrap gap-2">
          {!answer.grounded && (
            <Badge tone="warning" wrap>
              Not grounded — rollup unavailable
            </Badge>
          )}
          {answer.rollup_stale && <Badge tone="warning">Rollup stale</Badge>}
        </div>
      )}
      {answer.counts && <Counts counts={answer.counts} />}
      <Citations items={answer.citations} />
      {answer.feed && <p className="text-muted">Referenced feed: {answer.feed.generated_at}</p>}
    </>
  );
}
