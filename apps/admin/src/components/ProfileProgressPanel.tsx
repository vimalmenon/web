import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  askProfileProgress,
  getProfileProgressFeed,
  recordProfileProgressFeed,
  type ProfileProgressAnswer,
  type ProfileProgressFeedItem,
} from '../lib/oracle';
import { ChatAnswer, Citations, Counts, Stories } from './ProfileProgressParts';
import { ProfileScopeNotice } from './ProfileScopeNotice';
import { profileLabel } from '../lib/profileLabels';
import { usePageProfile } from '../lib/profileScope';
import { Badge, Button, Card, EmptyNote, ErrorNote, Input, Skeleton } from './ui';

type FeedState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; latest: ProfileProgressFeedItem | null };

type ChatMessage = { question: string } & (
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; answer: ProfileProgressAnswer }
);

export default function ProfileProgressPanel({ profile }: { profile: string }) {
  return <ProfileProgress key={profile} profile={profile} />;
}

function ProfileProgress({ profile }: { profile: string }) {
  const questionId = useId();
  const pageScope = usePageProfile();
  const displayLabel = profileLabel(profile, pageScope.profiles);
  const [feed, setFeed] = useState<FeedState>({ status: 'loading' });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const asking = messages[messages.length - 1]?.status === 'loading';

  useEffect(() => {
    let ignore = false;
    void getProfileProgressFeed(profile).then(
      ({ latest }) => {
        if (!ignore) setFeed({ status: 'ready', latest });
      },
      (error: unknown) => {
        if (!ignore) {
          setFeed({
            status: 'error',
            message: error instanceof Error ? error.message : 'Could not load the progress feed.',
          });
        }
      }
    );
    return () => {
      ignore = true;
    };
  }, [profile, loadAttempt]);

  async function refresh() {
    setRefreshing(true);
    setRefreshError(null);
    try {
      const latest = await recordProfileProgressFeed(profile);
      setFeed({ status: 'ready', latest });
    } catch (error) {
      setRefreshError(
        error instanceof Error ? error.message : 'Could not update the progress feed.'
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitted = question.trim();
    if (!submitted || asking) return;
    setQuestion('');
    setMessages((previous) => [...previous, { question: submitted, status: 'loading' }]);
    let result: ChatMessage;
    try {
      const answer = await askProfileProgress(profile, submitted);
      result = { question: submitted, status: 'ready', answer };
    } catch (error) {
      result = {
        question: submitted,
        status: 'error',
        message: error instanceof Error ? error.message : 'Could not ask about progress.',
      };
    }
    setMessages((previous) => [...previous.slice(0, -1), result]);
  }

  const latest = feed.status === 'ready' ? feed.latest : null;
  const feedAction = (
    <Button
      className="min-h-11 w-full sm:w-auto"
      disabled={refreshing}
      onClick={() => void refresh()}
    >
      {refreshing ? 'Refreshing…' : latest ? 'Refresh feed' : 'Generate feed'}
    </Button>
  );

  return (
    <Card className="min-w-0 space-y-4 break-words wrap-anywhere text-sm">
      <ProfileScopeNotice
        profile={displayLabel}
        label={displayLabel}
        mode="scoped"
        note="Counts come from the feature rollup."
      />
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="min-w-0 font-semibold">Progress for {profile}</h3>
        {latest && feedAction}
      </div>
      {feed.status === 'loading' && <Skeleton />}
      {feed.status === 'error' && (
        <ErrorNote
          onRetry={() => {
            setFeed({ status: 'loading' });
            setLoadAttempt((attempt) => attempt + 1);
          }}
        >
          {feed.message}
        </ErrorNote>
      )}
      {feed.status === 'ready' && !latest && (
        <EmptyNote action={feedAction}>{`No progress feed yet for ${profile}.`}</EmptyNote>
      )}
      {refreshError && <ErrorNote>{refreshError}</ErrorNote>}
      {latest && (
        <>
          {(latest.rollup_stale || !latest.rollup_available) && (
            <div className="flex flex-wrap items-center gap-2">
              {latest.rollup_stale && (
                <>
                  <Badge tone="warning">Rollup stale</Badge>
                  <span className="text-muted">The feature rollup may be out of date.</span>
                </>
              )}
              {!latest.rollup_available && <Badge tone="danger">Counts unavailable</Badge>}
            </div>
          )}
          <p role="status" className="break-words wrap-anywhere">
            {latest.summary}
          </p>
          {latest.counts && <Counts counts={latest.counts} />}
          <Stories title="Done" items={latest.moved} empty="Nothing moved yet." />
          <Stories title="Blocked" items={latest.blocked} empty="Nothing blocked." />
          <Stories title="Next" items={latest.next} empty="Nothing queued next." />
          <Citations items={latest.citations} />
        </>
      )}
      <section aria-label="Progress chat" className="min-w-0 space-y-3 border-t border-border pt-4">
        <h4 className="font-medium">Ask about progress</h4>
        <form onSubmit={(event) => void ask(event)} className="space-y-1">
          <label htmlFor={questionId} className="text-muted">
            Ask about progress
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id={questionId}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              className="min-w-0 w-full sm:flex-1"
            />
            <Button type="submit" variant="primary" disabled={!question.trim() || asking}>
              Ask
            </Button>
          </div>
        </form>
        <ul aria-live="polite" className="space-y-3">
          {messages.map((message, index) => (
            <li
              key={index}
              className="min-w-0 space-y-2 rounded-card border border-border p-3 break-words wrap-anywhere"
            >
              <p className="font-medium">{message.question}</p>
              {message.status === 'loading' && <Skeleton rows={1} label="Asking…" />}
              {message.status === 'error' && <ErrorNote>{message.message}</ErrorNote>}
              {message.status === 'ready' && <ChatAnswer answer={message.answer} />}
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
