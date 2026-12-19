import { useCallback, useEffect, useState } from 'react';
import { EmptyNote, ErrorNote, Skeleton } from '../components/ui';
import { getReleaseNotes } from '../lib/helios';
import type { ReleaseNote } from '../lib/helios';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function repoLabel(repo: string): string {
  switch (repo) {
    case 'micro-army':
      return 'Platform';
    case 'web':
      return 'Admin / Web';
    case 'homelab-army':
      return 'Deploy';
    default:
      return repo;
  }
}

export default function ReleaseNotesPage() {
  const [releases, setReleases] = useState<ReleaseNote[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    setReleases(null);
    try {
      setReleases(await getReleaseNotes());
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const groups: [string, ReleaseNote[]][] = [];
  for (const r of releases ?? []) {
    const day = formatDate(r.merged_at);
    const last = groups[groups.length - 1];
    if (last && last[0] === day) last[1].push(r);
    else groups.push([day, [r]]);
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Release Notes</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Recent changes across the Complete Automate platform and admin dashboard, aggregated from
        merged pull requests.
      </p>

      <div className="mt-4">
        {error ? (
          <ErrorNote onRetry={() => void load()}>Could not load release notes.</ErrorNote>
        ) : releases === null ? (
          <Skeleton rows={4} label="Loading release notes" />
        ) : releases.length === 0 ? (
          <EmptyNote>
            No release notes yet. Merged pull requests will appear here once they ship.
          </EmptyNote>
        ) : null}
      </div>

      {groups.map(([day, items]) => (
        <section key={day} className="mt-6">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">{day}</h3>
          <ul className="mt-2 space-y-2">
            {items.map((r) => (
              <li
                key={`${r.repo}-${r.number}`}
                className="flex items-start gap-3 rounded-card border border-border bg-surface p-3"
              >
                <span className="mt-0.5 shrink-0 rounded border border-border px-1.5 py-0.5 text-[11px] text-muted">
                  {repoLabel(r.repo)}
                </span>
                <a
                  href={r.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium hover:text-primary hover:underline"
                >
                  {r.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
