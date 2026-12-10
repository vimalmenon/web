import { useCallback, useEffect, useState } from 'react';
import { Map, RefreshCw } from 'lucide-react';
import { getRoadmap, syncRoadmap } from '../lib/helios';
import type { Roadmap } from '../lib/helios';
import {
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
  StoryRow,
} from '../components/ui';

export default function RoadmapPage() {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loadingRoadmap, setLoadingRoadmap] = useState(false);
  const [syncingRoadmap, setSyncingRoadmap] = useState(false);
  const [error, setError] = useState(false);

  const refreshRoadmap = useCallback(async () => {
    setLoadingRoadmap(true);
    try {
      setRoadmap(await getRoadmap());
    } catch {
      // Roadmap is non-critical; keep it silent on initial load.
    } finally {
      setLoadingRoadmap(false);
    }
  }, []);

  useEffect(() => {
    void refreshRoadmap();
  }, [refreshRoadmap]);

  const onSyncRoadmap = async () => {
    setSyncingRoadmap(true);
    setError(false);
    try {
      setRoadmap(await syncRoadmap());
    } catch {
      setError(true);
    } finally {
      setSyncingRoadmap(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PONav />
      <PageHeader title="Roadmap" description="Review the product roadmap grouped by epic." />

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

      <Card className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Map aria-hidden className="h-4 w-4 text-primary" />
            Roadmap
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onSyncRoadmap()}
            disabled={syncingRoadmap}
          >
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            {syncingRoadmap ? 'Syncing…' : 'Sync to wiki'}
          </Button>
        </div>
        {loadingRoadmap ? (
          <Skeleton rows={5} />
        ) : roadmap ? (
          <div className="mt-4 space-y-4">
            {roadmap.epics.map((epic) => (
              <div key={epic.identifier}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {epic.title} <span className="font-normal normal-case">({epic.identifier})</span>
                </p>
                <ul className="mt-1 space-y-1">
                  {epic.stories.map((story) => (
                    <li key={story.identifier} className="space-y-1">
                      <StoryRow
                        identifier={story.identifier}
                        title={story.title}
                        priority={story.priority}
                        state={story.state}
                        labels={story.labels}
                      />
                      {story.description && (
                        <p className="line-clamp-2 text-xs text-muted" title={story.description}>
                          {story.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {roadmap.orphans.length > 0 && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Unparented
                </p>
                <ul className="mt-1 space-y-1">
                  {roadmap.orphans.map((story) => (
                    <li key={story.identifier} className="space-y-1">
                      <StoryRow
                        identifier={story.identifier}
                        title={story.title}
                        priority={story.priority}
                        state={story.state}
                        labels={story.labels}
                      />
                      {story.description && (
                        <p className="line-clamp-2 text-xs text-muted" title={story.description}>
                          {story.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <EmptyNote>No roadmap yet — click &quot;Sync to wiki&quot; to generate it.</EmptyNote>
        )}
      </Card>
    </div>
  );
}
