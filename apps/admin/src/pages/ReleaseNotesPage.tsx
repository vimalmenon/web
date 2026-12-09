import { useEffect, useState } from 'react';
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

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await getReleaseNotes();
        if (!cancelled) setReleases(data);
      } catch {
        if (!cancelled) setError(true);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const groups: [string, ReleaseNote[]][] = [];
  for (const r of releases ?? []) {
    const day = formatDate(r.merged_at);
    const last = groups[groups.length - 1];
    if (last && last[0] === day) last[1].push(r);
    else groups.push([day, [r]]);
  }

  return (
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Release Notes</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Recent changes across the Complete Automate platform and admin dashboard, aggregated from
        merged pull requests.
      </p>

      {error && <p className="mt-4 text-sm text-danger">Could not load release notes.</p>}
      {!error && releases === null && <p className="mt-4 text-sm text-muted">Loading…</p>}
      {releases !== null && releases.length === 0 && (
        <p className="mt-4 text-sm text-muted">No release notes yet.</p>
      )}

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
