import { useCallback, useEffect, useState } from 'react';
import { scanBacklogDuplicates, type DuplicatePair, type DuplicateStoryInfo } from '../lib/helios';
import { Badge, Button, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

const MAX_SHARED_TOKENS = 8;

export default function DuplicateReviewPanel() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [pairs, setPairs] = useState<DuplicatePair[]>([]);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const response = await scanBacklogDuplicates();
      if (response.error) {
        setStatus('error');
        return;
      }
      setPairs(response.pairs);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function formatSimilarity(score: number): string {
    return `${(score * 100).toFixed(0)}%`;
  }

  function similarityTone(score: number): 'danger' | 'warning' | 'info' {
    if (score >= 0.85) return 'danger';
    if (score >= 0.7) return 'warning';
    return 'info';
  }

  return (
    <Card>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-3">
        <div>
          <h3 className="text-base font-semibold">Duplicate Review Queue</h3>
          <p className="mt-1 text-sm text-muted">
            Suspected duplicate stories in the active backlog, flagged before grooming.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          Rescan
        </Button>
      </div>

      {status === 'loading' && (
        <div className="mt-4">
          <Skeleton rows={3} />
        </div>
      )}

      {status === 'error' && (
        <div className="mt-4 space-y-2">
          <ErrorNote>Failed to scan for duplicate stories.</ErrorNote>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Retry scan
          </Button>
        </div>
      )}

      {status === 'ready' && pairs.length === 0 && (
        <div className="mt-4">
          <EmptyNote>No duplicate stories detected in the active backlog.</EmptyNote>
        </div>
      )}

      {status === 'ready' && pairs.length > 0 && (
        <ul className="mt-4 space-y-4">
          {pairs.map((pair, idx) => (
            <li
              key={`${pair.story_a.identifier}-${pair.story_b.identifier}-${idx}`}
              className="rounded border border-border/60 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 sm:gap-2">
                <span className="text-xs text-muted">
                  {pair.shared_tokens.length} shared token
                  {pair.shared_tokens.length === 1 ? '' : 's'}
                </span>
                <Badge tone={similarityTone(pair.similarity)}>
                  {formatSimilarity(pair.similarity)} similar
                </Badge>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-3 lg:gap-4">
                <StoryCard story={pair.story_a} />
                <StoryCard story={pair.story_b} />
              </div>
              {pair.shared_tokens.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1 sm:gap-1.5">
                  <span className="text-xs text-muted">Shared:</span>
                  {pair.shared_tokens.slice(0, MAX_SHARED_TOKENS).map((token) => (
                    <Badge key={token} tone="neutral" size="sm">
                      {token}
                    </Badge>
                  ))}
                  {pair.shared_tokens.length > MAX_SHARED_TOKENS && (
                    <span className="text-xs text-muted">
                      +{pair.shared_tokens.length - MAX_SHARED_TOKENS} more
                    </span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function StoryCard({ story }: { story: DuplicateStoryInfo }) {
  return (
    <div className="rounded border border-border/40 bg-surface-muted/40 p-2">
      <div className="text-sm font-medium break-words">{story.title}</div>
      <div className="mt-1 flex flex-wrap items-center gap-1 sm:gap-2 text-xs text-muted">
        <span>{story.identifier}</span>
        {story.state && <span>{story.state}</span>}
        {story.priority !== null && story.priority !== undefined && <span>P{story.priority}</span>}
      </div>
    </div>
  );
}
