import { useEffect, useState } from 'react';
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
import { getMainStories } from '../lib/helios';
import type { MainStoryGroup } from '../lib/helios';
import { STORY_STATE, getStoryStateTone } from '../lib/po';

const linkClass = 'inline-flex min-h-11 items-center text-primary underline';

/**
 * The epic badge previously read only `started`, which is derived from a child being
 * Ready / In Progress / In Review. Once every child is Done that flag is false, so a
 * finished main story showed "Not started" next to "5 of 5 sub-stories done".
 */
function epicStatus(group: MainStoryGroup): {
  tone: 'primary' | 'success' | 'neutral';
  label: string;
} {
  if (group.total_children > 0 && group.done_children === group.total_children) {
    return { tone: 'success', label: STORY_STATE.DONE };
  }
  return group.started
    ? { tone: 'primary', label: 'Started' }
    : { tone: 'neutral', label: 'Not started' };
}

export default function StoryEpicsPage() {
  const [groups, setGroups] = useState<MainStoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const refresh = () => setAttempt((previous) => previous + 1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    void getMainStories()
      .then((result) => {
        if (active) setGroups(result);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <>
      <StoriesNav />
      <PageHeader
        title="Epics & main stories"
        description="Main stories with their sub-stories and completion status."
        actions={
          <Button className="min-h-11!" aria-busy={loading} disabled={loading} onClick={refresh}>
            Refresh
          </Button>
        }
      />
      {error ? (
        <ErrorNote onRetry={refresh}>Could not load main stories.</ErrorNote>
      ) : loading && groups.length === 0 ? (
        <Card>
          <Skeleton />
        </Card>
      ) : groups.length === 0 ? (
        <EmptyNote>
          No main stories with sub-stories yet. Group sub-stories under a main story from Create
          Story or Backlog intake.
        </EmptyNote>
      ) : (
        <ul className="space-y-3">
          {groups.map((group) => (
            <Card as="li" key={group.identifier} className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <h3 className="min-w-0 break-words wrap-anywhere font-semibold">
                  {group.identifier}: {group.title}
                </h3>
                <span className="shrink-0">
                  <Badge tone={epicStatus(group).tone} size="md">
                    {epicStatus(group).label}
                  </Badge>
                </span>
              </div>
              <p className="text-sm text-muted">
                {group.done_children} of {group.total_children} sub-stories done
              </p>
              <ul className="divide-y divide-border">
                {group.children.map((child) => (
                  <li
                    key={child.identifier}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1"
                  >
                    <Link
                      to={`/work/stories/epics/${encodeURIComponent(child.identifier)}`}
                      className={`${linkClass} min-w-0`}
                    >
                      <span className="min-w-0 break-words wrap-anywhere">
                        {child.identifier}: {child.title}
                      </span>
                    </Link>
                    <Badge tone={getStoryStateTone(child.state)} size="md">
                      {child.state ?? 'No state'}
                    </Badge>
                  </li>
                ))}
              </ul>
              <Link to="/stories/backlog" className={linkClass}>
                Manage in Backlog
              </Link>
            </Card>
          ))}
        </ul>
      )}
    </>
  );
}
