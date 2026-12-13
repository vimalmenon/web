import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { FormEvent, MouseEvent, useEffect, useState } from 'react';
import {
  activateFocusArea,
  addFocusArea,
  clearActiveFocus,
  deleteFocusArea,
  listFocusAreas,
} from '../lib/oracle';
import { Button, Card, ClearableInput, EmptyNote, ErrorNote, Skeleton } from './ui';

export default function FocusManagement() {
  const [focuses, setFocuses] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void listFocusAreas()
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
      })
      .catch(() => {
        setError('Could not load focus areas.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const activate = (focusName: string) => {
    setError('');
    setActivating(focusName);

    void activateFocusArea(focusName)
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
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

    void addFocusArea(trimmedName)
      .then((result) => {
        setFocuses(result.focuses);
        setActive(result.active);
        setName('');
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
        <h3 className="text-lg font-semibold">Focus areas</h3>
      </div>

      <p className="mt-2 text-sm text-muted">
        Choose which app or feature the Oracle should target next.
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
              {focuses.map((focusName) => (
                <div
                  key={focusName}
                  className={`flex min-w-0 items-center rounded-lg ${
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
                  <button
                    type="button"
                    aria-label={`Delete ${focusName}`}
                    disabled={deleting !== null}
                    onClick={(event) => remove(event, focusName)}
                    className="mr-1 min-h-11 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {active && (
              <Button
                type="button"
                variant="outline"
                disabled={clearing || deleting !== null || activating !== null}
                onClick={clear}
                className="mt-3 w-full sm:w-auto"
              >
                {clearing ? 'Clearing…' : 'Clear active focus'}
              </Button>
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
