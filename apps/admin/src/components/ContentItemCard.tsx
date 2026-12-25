import { useEffect, useState } from 'react';
import { Check, Copy, Lock, Trash2, Unlock, Wand2 } from 'lucide-react';
import {
  advanceItem,
  backItem,
  deleteItem,
  enhanceItem,
  patchItem,
  reviseItem,
  PHASES,
  type ContentFlow,
  type ContentItem,
} from '../lib/helios';
import { Badge, Button, ClearableInput, Input } from './ui';
import { ContentItemMetadata } from './ContentItemMetadata';
import PhaseStepper from './PhaseStepper';

export function ContentItemCard({
  flow,
  item,
  draftLabel,
  defaultLength,
  onUpdate,
  onDelete,
}: {
  flow: ContentFlow;
  item: ContentItem;
  draftLabel: string;
  defaultLength: string;
  onUpdate: (item: ContentItem) => void;
  onDelete: (id: string) => void;
}) {
  const [draft, setDraft] = useState(item.draft ?? '');
  const [length, setLength] = useState(item.length ?? '');
  const [scope, setScope] = useState('');
  const [enhanceInstr, setEnhanceInstr] = useState('');
  const [keep, setKeep] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setDraft(item.draft ?? '');
  }, [item.draft]);

  useEffect(() => {
    setLength(item.length ?? '');
  }, [item.length]);

  const run = async (key: string, fn: () => Promise<ContentItem>) => {
    setBusy(key);
    try {
      onUpdate(await fn());
    } catch {
      /* ignore — card stays as-is */
    } finally {
      setBusy(null);
    }
  };

  const toggleKeep = (title: string) => {
    setKeep((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });
  };

  const dump = async () => {
    try {
      await deleteItem(flow, item.id);
    } catch {
      /* ignore */
    }
    onDelete(item.id);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const handleAdvance = () => {
    void run('advance', async () => {
      if (item.phase === 'outline' && length !== (item.length ?? '')) {
        await patchItem(flow, item.id, { length });
      }
      return await advanceItem(flow, item.id);
    });
  };

  const idx = PHASES.indexOf(item.phase as (typeof PHASES)[number]);
  const prevPhase = idx > 0 ? PHASES[idx - 1] : null;

  const meta = item.metadata;

  return (
    <li className="rounded-card border border-border bg-surface p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{item.topic}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1 sm:gap-1.5">
            <Badge tone="primary">{item.phase}</Badge>
            {item.audience && item.audience !== 'general' && (
              <Badge tone="info">{item.audience}</Badge>
            )}
            {item.tone && item.tone !== 'professional' && <Badge tone="neutral">{item.tone}</Badge>}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => void dump()}>
          <Trash2 aria-hidden className="h-3.5 w-3.5" />
          Dump
        </Button>
      </div>

      {item.angle && <p className="mt-2 text-xs text-muted">Angle: {item.angle}</p>}

      <div className="mt-3">
        <PhaseStepper
          current={item.phase}
          busy={busy !== null}
          onAdvance={() => void handleAdvance()}
          onBack={() => {
            if (prevPhase) void run('back', () => backItem(flow, item.id, prevPhase));
          }}
        />
      </div>

      {item.phase === 'outline' && (
        <div className="mt-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-muted">Length</label>
          <Input
            type="text"
            value={length}
            onChange={(e) => setLength(e.target.value)}
            placeholder={defaultLength}
            aria-label="Length"
            className="mt-1 w-full"
          />
          <p className="mt-1 text-xs text-muted">
            Set the target length before advancing to draft (leave empty for the default).
          </p>
        </div>
      )}

      {item.brief && (
        <div className="mt-3 rounded border border-border bg-surface-muted p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Research brief</p>
          {item.brief.key_facts && (
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
              {item.brief.key_facts}
            </p>
          )}
          {item.brief.angle && (
            <p className="mt-1 text-sm text-foreground">
              <span className="text-muted">Angle:</span> {item.brief.angle}
            </p>
          )}
          {item.brief.unique && (
            <p className="mt-1 text-sm text-foreground">
              <span className="text-muted">Unique:</span> {item.brief.unique}
            </p>
          )}
        </div>
      )}

      {item.outline.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Outline</p>
          <ul className="mt-1.5 space-y-1">
            {item.outline.map((s) => (
              <li
                key={s.title}
                className="flex flex-wrap items-center justify-between gap-1 rounded border border-border bg-surface-muted px-2.5 py-1.5 sm:gap-2"
              >
                <span className="text-sm text-foreground">{s.title}</span>
                {item.phase === 'revise' && (
                  <button
                    type="button"
                    onClick={() => toggleKeep(s.title)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted hover:text-foreground sm:gap-1.5"
                  >
                    {keep.has(s.title) ? (
                      <>
                        <Lock aria-hidden className="h-3 w-3" /> Keep
                      </>
                    ) : (
                      <>
                        <Unlock aria-hidden className="h-3 w-3" /> Free
                      </>
                    )}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {item.draft && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted">
              {draftLabel}
            </label>
            <button
              type="button"
              onClick={() => void copy()}
              className="flex items-center gap-1 rounded border border-border px-2 py-1 text-xs text-muted transition-colors hover:text-foreground sm:gap-1.5"
            >
              <Copy aria-hidden className="h-3 w-3" />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <textarea
            value={draft}
            aria-label={draftLabel}
            onChange={(e) => setDraft(e.target.value)}
            rows={14}
            className="mt-1 w-full rounded border border-border bg-surface px-3 py-2 font-mono text-sm leading-relaxed text-foreground focus:border-primary focus:outline-none"
          />
        </div>
      )}

      <ContentItemMetadata meta={meta} sources={item.sources} />

      {item.phase === 'revise' && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ClearableInput
              value={scope}
              onChange={setScope}
              placeholder="Change scope (e.g. narrow to just the cost comparison)"
              aria-label="Change scope"
              className="px-3 py-2"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void run('revise', () => reviseItem(flow, item.id, scope, [...keep]))}
            >
              {busy === 'revise' ? '…' : 'Revise'}
            </Button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <ClearableInput
              value={enhanceInstr}
              onChange={setEnhanceInstr}
              placeholder="Enhance (e.g. make the hook punchier)"
              aria-label="Enhance instructions"
              className="px-3 py-2"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void run('enhance', () => enhanceItem(flow, item.id, enhanceInstr))}
            >
              <Wand2 aria-hidden className="h-3.5 w-3.5" />
              {busy === 'enhance' ? '…' : 'Enhance'}
            </Button>
          </div>
        </div>
      )}

      {item.draft && (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3 sm:gap-3">
          <Button
            variant="primary"
            size="sm"
            disabled={busy !== null}
            onClick={() => void run('save', () => patchItem(flow, item.id, { draft }))}
          >
            <Check aria-hidden className="h-3.5 w-3.5" />
            {busy === 'save' ? '…' : 'Save edits'}
          </Button>
        </div>
      )}
    </li>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
