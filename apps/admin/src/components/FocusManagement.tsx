import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { FormEvent, MouseEvent, useEffect, useState } from 'react';
import { getFeatures } from '../lib/features';
import {
  activateFocusArea,
  addFocusArea,
  clearActiveFocus,
  deleteFocusArea,
  listFocusAreas,
} from '../lib/oracle';
import { Badge, Button, Card, ClearableInput, EmptyNote, ErrorNote, Skeleton } from './ui';

export default function FocusManagement() {
  const [focuses, setFocuses] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [features, setFeatures] = useState<Record<string, string | null>>({});
  const [featureCatalog, setFeatureCatalog] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [name, setName] = useState('');
  const [feature, setFeature] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void listFocusAreas()
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setFeatures(result.features ?? {});
      })
      .catch(() => {
        setError('Could not load focus areas.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    void getFeatures()
      .then((result) => {
        setFeatureCatalog([
          ...new Set(
            result
              .filter((entry) => entry.canonical_feature_key !== null)
              .map((entry) => entry.name)
          ),
        ]);
      })
      .catch(() => {});
  }, []);

  const activate = (focusName: string) => {
    setError('');
    setActivating(focusName);

    void activateFocusArea(focusName)
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setFeatures(result.features ?? {});
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        setActivating(null);
      });
  };

  const remove = (event: MouseEvent<HTMLButtonElement>, focusName: string) => {
    event.stopPropagation();
    setError('');
    setDeleting(focusName);

    void deleteFocusArea(focusName)
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setFeatures(result.features ?? {});
        setConfirmingDelete(null);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        setDeleting(null);
      });
  };

  const clear = () => {
    setError('');
    setClearing(true);

    void clearActiveFocus()
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setFeatures(result.features ?? {});
        setConfirmingClear(false);
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        setClearing(false);
      });
  };

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Focus name is required.');
      return;
    }

    if (focuses.some((focusName) => focusName.toLowerCase() === trimmedName.toLowerCase())) {
      setError(`Focus '${trimmedName}' already exists.`);
      return;
    }

    setAdding(true);

    void addFocusArea(trimmedName, feature || null)
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setFeatures(result.features ?? {});
        setName('');
        setFeature('');
      })
      .catch((reason: unknown) => {
        setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        setAdding(false);
      });
  };

  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();
  const similarFocus =
    trimmedName &&
    focuses.find((focusName) => {
      const normalizedFocus = focusName.toLowerCase();
      return (
        normalizedFocus !== normalizedName &&
        (normalizedFocus.includes(normalizedName) || normalizedName.includes(normalizedFocus))
      );
    });

  return (
    <Card as="section">
      <div className="flex items-center gap-2">
        <SlidersHorizontal aria-hidden className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Focus areas (categories)</h3>
      </div>

      <p className="mt-2 text-sm text-muted">
        Create and manage focus areas (categories) to steer which app or feature the team targets
        next.
      </p>

      {error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-4">
        {loading ? (
          <Skeleton rows={3} />
        ) : focuses.length === 0 ? (
          <EmptyNote>No focus areas yet.</EmptyNote>
        ) : (
          <div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {focuses.map((focusName) => {
                const mappedFeature = features[focusName];

                return (
                  <div
                    key={focusName}
                    className={`flex min-w-0 flex-wrap items-center rounded-lg ${
                      active === focusName
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-surface'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={active === focusName}
                      disabled={activating !== null || deleting !== null}
                      onClick={() => activate(focusName)}
                      className={`min-h-11 min-w-0 flex-1 whitespace-normal break-words px-3 py-2 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        active === focusName
                          ? 'hover:bg-primary-dark'
                          : 'rounded-lg hover:bg-surface-muted'
                      }`}
                    >
                      {focusName}
                    </button>
                    <Badge
                      tone={active === focusName ? 'success' : 'neutral'}
                      className="mr-2 shrink-0"
                    >
                      {active === focusName ? 'Active' : 'Inactive'}
                    </Badge>
                    {mappedFeature ? (
                      <Badge className="mr-2 max-w-full break-words">{mappedFeature}</Badge>
                    ) : (
                      active === focusName && (
                        <Badge tone="warning" className="mr-2">
                          No feature mapped
                        </Badge>
                      )
                    )}
                    {confirmingDelete === focusName ? (
                      <>
                        <button
                          type="button"
                          aria-label={`Confirm delete ${focusName}`}
                          disabled={deleting !== null}
                          onClick={(event) => remove(event, focusName)}
                          className="mr-1 min-h-11 shrink-0 rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          aria-label={`Cancel delete ${focusName}`}
                          disabled={deleting !== null}
                          onClick={() => setConfirmingDelete(null)}
                          className="mr-1 min-h-11 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${focusName}`}
                        disabled={deleting !== null}
                        onClick={() => setConfirmingDelete(focusName)}
                        className="mr-1 min-h-11 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 aria-hidden className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {active && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={clearing || deleting !== null || activating !== null}
                  onClick={confirmingClear ? clear : () => setConfirmingClear(true)}
                  className={confirmingClear ? 'text-danger' : 'w-full sm:w-auto'}
                >
                  {clearing
                    ? 'Clearing…'
                    : confirmingClear
                      ? 'Confirm clear active focus?'
                      : 'Clear active focus'}
                </Button>
                {confirmingClear && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={clearing}
                    onClick={() => setConfirmingClear(false)}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={add}>
        <ClearableInput
          value={name}
          onChange={setName}
          placeholder="Add a focus area"
          aria-label="Focus area name"
          disabled={adding}
        />
        <select
          aria-label="Focus feature (optional)"
          value={feature}
          onChange={(event) => setFeature(event.target.value)}
          disabled={adding}
          className="min-h-11 w-full rounded border border-border bg-surface px-2 py-1.5 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-auto"
        >
          <option value="">No feature (auto-detect)</option>
          {featureCatalog.map((featureName) => (
            <option key={featureName} value={featureName}>
              {featureName}
            </option>
          ))}
        </select>
        <Button
          type="submit"
          variant="primary"
          disabled={adding}
          className="w-full shrink-0 sm:w-auto"
        >
          {adding ? 'Adding…' : 'Add'}
        </Button>
      </form>

      {similarFocus && (
        <p className="mt-2 text-sm text-muted">
          Similar to &apos;{similarFocus}&apos; — add anyway?
        </p>
      )}
    </Card>
  );
}
