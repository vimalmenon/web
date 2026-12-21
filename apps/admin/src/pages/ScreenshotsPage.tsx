import { useCallback, useEffect, useState } from 'react';
import { Camera, ExternalLink, RefreshCw, Upload } from 'lucide-react';
import {
  addScreenshot,
  createStory,
  createStoryFromInput,
  deleteScreenshot,
  getScreenshotImage,
  getScreenshotSuggestions,
  listScreenshots,
  suggestScreenshot,
} from '../lib/helios';
import type {
  CaptureSuggestionsResponse,
  DesignSuggestResponse,
  ScreenshotRecord,
} from '../lib/helios';
import { focusOracle } from '../lib/oracle';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  Input,
  PageHeader,
  Select,
  Skeleton,
  type Tone,
} from '../components/ui';
import DesignWikiSection from '../components/DesignWikiSection';

const WEBSITES = [
  { value: 'admin', label: 'Admin' },
  { value: 'vimal-menon', label: 'Vimal Menon' },
  { value: 'complete-automate', label: 'Complete Automate' },
];

const VIEWPORTS = ['desktop', 'mobile', 'tablet', '390x844'];

const SCOPE_OPTIONS = [
  { value: 'screen', label: 'Full screen' },
  { value: 'component', label: 'Component only' },
] as const;

const CAPTURE_TONES: Record<string, Tone> = {
  pending: 'warning',
  running: 'info',
  done: 'success',
  failed: 'danger',
};

const SEVERITY_TONE: Record<string, Tone> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
};

const SEVERITY_PRIORITY: Record<string, number> = {
  high: 1,
  medium: 2,
  low: 3,
};

const WIKI_BASE = 'https://wiki.completeautomate.com';

type SuggestionAction =
  'creating' | 'created' | 'sending' | 'sent' | 'oracleSending' | 'oracleSent';

function ScreenshotThumbnail({ item }: { item: ScreenshotRecord }) {
  const { id, url } = item;
  const label = item.scene || item.name;
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(null);
    setFailed(false);
    if (!url) return;

    let active = true;
    let objectUrl: string | undefined;
    const revoke = () => {
      if (objectUrl?.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // Some environments do not support object URL cleanup.
        }
      }
    };
    void getScreenshotImage(id)
      .then((image) => {
        objectUrl = image;
        if (active) setSrc(image);
        else revoke();
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      revoke();
    };
  }, [id, url]);

  if (!url || failed) {
    const message = url ? 'Preview unavailable' : 'No image';
    return (
      <div
        className="flex h-20 w-full items-center justify-center rounded border border-dashed border-border bg-surface-muted/30 text-xs text-muted sm:w-28"
        aria-label={`${message} for ${label}`}
      >
        {message}
      </div>
    );
  }

  if (!src) {
    return (
      <div className="h-20 w-full sm:w-28">
        <Skeleton rows={1} label={`Loading thumbnail for ${label}`} />
      </div>
    );
  }

  return (
    // prettier-ignore
    <img src={src} alt={`${label} preview`} className="h-20 w-full rounded border border-border object-cover sm:w-28" onError={() => setFailed(true)} />
  );
}

export default function ScreenshotsPage() {
  const [items, setItems] = useState<ScreenshotRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [scene, setScene] = useState('');
  const [website, setWebsite] = useState('admin');
  const [viewport, setViewport] = useState('');
  const [scope, setScope] = useState('screen');
  const [url, setUrl] = useState('');
  const [pageFilter, setPageFilter] = useState('');
  const [viewportFilter, setViewportFilter] = useState('');
  const [since, setSince] = useState('');
  const [imageData, setImageData] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<
    Record<
      string,
      DesignSuggestResponse & Partial<Pick<CaptureSuggestionsResponse, 'status' | 'error'>>
    >
  >({});
  const [suggestionActions, setSuggestionActions] = useState<
    Partial<Record<string, SuggestionAction>>
  >({});
  const [error, setError] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadPersistedSuggestions = useCallback(async (records: ScreenshotRecord[]) => {
    const entries = await Promise.all(
      records.map(async (item) => {
        try {
          return [item.id, await getScreenshotSuggestions(item.id)] as const;
        } catch {
          return [item.id, null] as const;
        }
      })
    );
    setSuggestions((current) => {
      const next = { ...current };
      for (const [id, result] of entries) {
        if (result) next[id] = result;
      }
      return next;
    });
  }, []);

  const refresh = useCallback(
    async (filters: { page?: string; viewport?: string; since?: string } = {}) => {
      setLoading(true);
      setError(false);
      try {
        const data = await listScreenshots(filters);
        setItems(data);
        void loadPersistedSuggestions(data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [loadPersistedSuggestions]
  );

  useEffect(() => {
    void refresh({ page: pageFilter, viewport: viewportFilter, since });
  }, [pageFilter, viewportFilter, since, refresh]);

  const view = (item: ScreenshotRecord) => {
    setViewing(item.id);
    setImageError(false);
  };

  useEffect(() => {
    if (!viewing) {
      setImageUrl(null);
      return;
    }

    setImageUrl(null);
    let active = true;
    void getScreenshotImage(viewing)
      .then((url) => {
        if (active) setImageUrl(url);
      })
      .catch(() => {
        if (active) setImageError(true);
      });

    return () => {
      active = false;
    };
  }, [viewing]);

  const remove = async (id: string) => {
    if (!window.confirm('Delete this screenshot?')) return;
    setDeleting(id);
    try {
      await deleteScreenshot(id);
      await refresh({ page: pageFilter, viewport: viewportFilter, since });
    } catch {
      await refresh({ page: pageFilter, viewport: viewportFilter, since });
      setError(true);
    } finally {
      setDeleting(null);
    }
  };

  const onFile = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setImageData(dataUrl.split(',')[1] ?? dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if ((!imageData && !url.trim()) || !scene.trim()) return;
    setSaving(true);
    setError(false);
    try {
      await addScreenshot({
        name: fileName || undefined,
        data: imageData ?? undefined,
        url: url.trim() || undefined,
        scene: scene.trim(),
        website,
        viewport: viewport.trim() || undefined,
        scope,
      });
      setScene('');
      setViewport('');
      setUrl('');
      setImageData(null);
      setFileName('');
      await refresh({ page: pageFilter, viewport: viewportFilter, since });
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const suggest = async (id: string) => {
    setSuggesting(id);
    setError(false);
    try {
      const result = await suggestScreenshot(id);
      setSuggestions((current) => ({ ...current, [id]: result }));
    } catch {
      setError(true);
    } finally {
      setSuggesting(null);
    }
  };

  const createSuggestionStory = async (
    key: string,
    title: string,
    description: string,
    severity: string,
    component: string,
    standard: string
  ) => {
    setSuggestionActions((current) => ({ ...current, [key]: 'creating' }));
    setError(false);
    const desc = [
      `${description}\n\nSeverity: ${severity}`,
      component && `Component: ${component}`,
      standard && `Standard: ${standard}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await createStory(title, desc, SEVERITY_PRIORITY[severity]);
      setSuggestionActions((current) => ({ ...current, [key]: 'created' }));
    } catch {
      setSuggestionActions((current) => ({ ...current, [key]: undefined }));
      setError(true);
    }
  };

  const sendSuggestionToPo = async (
    key: string,
    title: string,
    description: string,
    severity: string,
    component: string,
    standard: string
  ) => {
    setSuggestionActions((current) => ({ ...current, [key]: 'sending' }));
    setError(false);
    const input = [
      `UX review: ${title} (${severity}) — ${description}`,
      component && `Component: ${component}`,
      standard && `Standard: ${standard}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await createStoryFromInput(input);
      setSuggestionActions((current) => ({ ...current, [key]: 'sent' }));
    } catch {
      setSuggestionActions((current) => ({ ...current, [key]: undefined }));
      setError(true);
    }
  };

  const sendSuggestionToOracle = async (
    key: string,
    title: string,
    description: string,
    severity: string,
    component: string,
    standard: string
  ) => {
    setSuggestionActions((current) => ({ ...current, [key]: 'oracleSending' }));
    setError(false);
    const input = [
      `UX review: ${title} (${severity}) — ${description}`,
      component && `Component: ${component}`,
      standard && `Standard: ${standard}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await focusOracle(input);
      setSuggestionActions((current) => ({ ...current, [key]: 'oracleSent' }));
    } catch {
      setSuggestionActions((current) => ({ ...current, [key]: undefined }));
      setError(true);
    }
  };

  return (
    <div className="mx-auto w-full">
      <PageHeader
        title="UX Designer"
        description="Upload a screen and get an AI design review; turn findings into stories."
      />

      {error && <ErrorNote>Could not reach the screenshots service.</ErrorNote>}

      <Card className="mt-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Camera aria-hidden className="h-4 w-4 text-primary" />
          Add a screenshot
        </h3>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="scene">
              Scene
            </label>
            <Input
              id="scene"
              value={scene}
              onChange={(e) => setScene(e.target.value)}
              placeholder="e.g. Dashboard overview, Login page, Settings"
              className="mt-1 w-full"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="website">
              Website
            </label>
            <Select
              id="website"
              value={website}
              onChange={setWebsite}
              options={WEBSITES}
              className="mt-1 w-full"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="viewport">
              Viewport
            </label>
            <Input
              id="viewport"
              value={viewport}
              onChange={(e) => setViewport(e.target.value)}
              placeholder="desktop / mobile / tablet / 390x844"
              className="mt-1 w-full"
            />
            <div className="mt-1 flex flex-wrap gap-1">
              {VIEWPORTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setViewport(preset)}
                  className="min-h-11 rounded border border-border px-3 text-xs text-muted hover:text-foreground"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="scope">
              Capture scope
            </label>
            <Select
              id="scope"
              value={scope}
              onChange={setScope}
              options={SCOPE_OPTIONS}
              className="mt-1 w-full"
            />
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="file">
              Image (file)
            </label>
            <input
              id="file"
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
              className="mt-1 block w-full text-sm text-muted"
            />
            {fileName && <p className="mt-1 text-xs text-muted">{fileName}</p>}
          </div>
          <div>
            <label className="text-xs font-medium text-muted" htmlFor="url">
              …or URL
            </label>
            <Input
              id="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
              className="mt-1 w-full"
            />
          </div>
        </div>

        <div className="mt-4">
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={saving || (!imageData && !url.trim()) || !scene.trim()}
          >
            <Upload aria-hidden className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : 'Save screenshot'}
          </Button>
        </div>
      </Card>

      <DesignWikiSection />

      <section className="mt-8">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-muted">Library</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh({ page: pageFilter, viewport: viewportFilter, since })}
          >
            <RefreshCw aria-hidden className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          <Select
            aria-label="Filter by viewport"
            value={viewportFilter}
            onChange={setViewportFilter}
            options={[
              { value: '', label: 'All viewports' },
              ...VIEWPORTS.map((preset) => ({ value: preset, label: preset })),
            ]}
            className="w-full sm:w-auto"
          />
          <Input
            aria-label="Filter by page"
            value={pageFilter}
            onChange={(e) => setPageFilter(e.target.value)}
            placeholder="Page"
          />
          <Input
            aria-label="Filter screenshots since"
            type="date"
            value={since}
            onChange={(e) => setSince(e.target.value)}
          />
        </div>

        {loading ? (
          <Skeleton rows={3} label="Loading screenshots" />
        ) : items.length === 0 ? (
          !error && (
            <EmptyNote>
              No screenshots yet. Add a URL or upload an image above to create your first capture.
            </EmptyNote>
          )
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {items.map((item) => {
              const result = suggestions[item.id];
              const captureStatus = item.capture_status ?? (item.url ? 'done' : null);

              return (
                <li key={item.id} className="rounded border border-border bg-surface p-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <ScreenshotThumbnail item={item} />
                    <div className="min-w-0 flex-1">
                      <p className="wrap-anywhere text-sm font-medium text-foreground">
                        {item.scene || item.name}
                      </p>
                      <p className="mt-0.5 wrap-anywhere text-xs text-muted">
                        {WEBSITES.find((w) => w.value === item.website)?.label ?? item.website}
                        {' · '}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.viewport && <Badge wrap>{item.viewport}</Badge>}
                        {item.scope && (
                          <Badge tone={item.scope === 'component' ? 'warning' : 'neutral'} wrap>
                            {item.scope === 'component' ? 'Component' : 'Full screen'}
                          </Badge>
                        )}
                        {captureStatus && (
                          <Badge tone={CAPTURE_TONES[captureStatus] ?? 'neutral'} wrap>
                            Capture: {captureStatus}
                          </Badge>
                        )}
                      </div>
                      {item.capture_error && (
                        <p role="alert" className="mt-1 break-words text-xs text-muted">
                          Capture error: {item.capture_error}
                        </p>
                      )}
                      {item.source_url && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex min-h-11 max-w-full items-center gap-1 break-all text-xs text-primary hover:underline"
                        >
                          <ExternalLink aria-hidden className="h-3 w-3 shrink-0" />
                          <span className="break-all">{item.source_url}</span>
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void suggest(item.id)}
                      disabled={suggesting !== null}
                    >
                      {suggesting === item.id ? 'Reviewing…' : 'Review'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => void view(item)}>
                      View
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void remove(item.id)}
                      disabled={deleting !== null}
                    >
                      {deleting === item.id ? 'Deleting…' : 'Delete'}
                    </Button>
                  </div>

                  {result && (
                    <div className="mt-3 space-y-2 wrap-anywhere border-t border-border pt-3">
                      {result.error ? (
                        <ErrorNote>Suggestions unavailable: {result.error}</ErrorNote>
                      ) : result.suggestions.length === 0 ? (
                        <p className="text-xs text-muted">
                          No UI/UX suggestions for this capture yet.
                        </p>
                      ) : null}
                      {result.standards_article && (
                        <a
                          href={`${WIKI_BASE}/wiki/${result.standards_article}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex min-h-11 items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <ExternalLink aria-hidden className="h-3 w-3" />
                          View design standards in the wiki
                        </a>
                      )}
                      {result.suggestions.map((suggestion, index) => {
                        const key = `${item.id}-${index}`;
                        const action = suggestionActions[key];
                        const disabled = action !== undefined;

                        return (
                          <div
                            key={`${suggestion.title}-${index}`}
                            className="rounded border border-border bg-surface-muted/30 p-2"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-semibold text-foreground">
                                {suggestion.title}
                              </p>
                              <Badge tone={SEVERITY_TONE[suggestion.severity] ?? 'neutral'} wrap>
                                {suggestion.severity}
                              </Badge>
                              {suggestion.component && (
                                <span className="text-xs text-muted">{suggestion.component}</span>
                              )}
                              {suggestion.standard && (
                                <span className="text-xs text-muted">
                                  Standard: {suggestion.standard}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-foreground">
                              {suggestion.description}
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={disabled}
                                onClick={() =>
                                  void createSuggestionStory(
                                    key,
                                    suggestion.title,
                                    suggestion.description,
                                    suggestion.severity,
                                    suggestion.component,
                                    suggestion.standard
                                  )
                                }
                              >
                                {action === 'creating'
                                  ? 'Creating…'
                                  : action === 'created'
                                    ? 'Created ✓'
                                    : 'Create story'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={disabled}
                                onClick={() =>
                                  void sendSuggestionToPo(
                                    key,
                                    suggestion.title,
                                    suggestion.description,
                                    suggestion.severity,
                                    suggestion.component,
                                    suggestion.standard
                                  )
                                }
                              >
                                {action === 'sending'
                                  ? 'Sending…'
                                  : action === 'sent'
                                    ? 'Sent ✓'
                                    : 'Send to PO'}
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={disabled}
                                onClick={() =>
                                  void sendSuggestionToOracle(
                                    key,
                                    suggestion.title,
                                    suggestion.description,
                                    suggestion.severity,
                                    suggestion.component,
                                    suggestion.standard
                                  )
                                }
                              >
                                {action === 'oracleSending'
                                  ? 'Sharing…'
                                  : action === 'oracleSent'
                                    ? 'Shared ✓'
                                    : 'Send to Oracle'}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                      {result.warnings.map((warning, index) => (
                        <p key={`${warning}-${index}`} className="text-xs text-muted">
                          {warning}
                        </p>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {viewing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => {
            setViewing(null);
            setImageUrl(null);
            setImageError(false);
          }}
        >
          <div
            className="relative w-full max-w-3xl rounded-lg bg-surface p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setViewing(null);
                setImageUrl(null);
                setImageError(false);
              }}
              aria-label="Close"
            >
              Close
            </Button>
            {imageError ? (
              <p role="alert" className="p-4 text-sm text-muted">
                Could not load screenshot.
              </p>
            ) : imageUrl ? (
              // prettier-ignore
              <img src={imageUrl} alt="Screenshot" className="max-h-[70vh] w-full rounded object-contain" />
            ) : (
              <div className="p-4">
                <Skeleton rows={1} label="Loading screenshot" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
