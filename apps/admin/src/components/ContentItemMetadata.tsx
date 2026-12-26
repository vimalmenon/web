import { Badge } from './ui';
import type { ContentItem } from '../lib/helios';

export function ContentItemMetadata({
  meta,
  sources,
}: {
  meta: ContentItem['metadata'];
  sources: ContentItem['sources'];
}) {
  return (
    <>
      {meta && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Metadata</p>
          {meta.title && <p className="text-sm font-semibold text-foreground">{meta.title}</p>}
          {meta.titles && meta.titles.length > 0 && (
            <ul className="space-y-1">
              {meta.titles.map((t) => (
                <li key={t} className="text-sm text-foreground">
                  {t}
                </li>
              ))}
            </ul>
          )}
          {meta.description && (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {meta.description}
            </p>
          )}
          {meta.tags && meta.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 sm:gap-1.5">
              {meta.tags.map((t) => (
                <Badge key={t} tone="neutral">
                  {t}
                </Badge>
              ))}
            </div>
          )}
          {meta.slug && <p className="text-sm text-muted">/{meta.slug}</p>}
          {meta.chapters && meta.chapters.length > 0 && (
            <ul className="space-y-1">
              {meta.chapters.map((c) => (
                <li key={`${c.time}-${c.title}`} className="flex gap-2 text-sm sm:gap-3">
                  <span className="shrink-0 font-mono text-muted">{c.time}</span>
                  <span className="text-foreground">{c.title}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {sources.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Sources</p>
          <ul className="mt-1.5 space-y-1">
            {sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-primary hover:underline"
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
