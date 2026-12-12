import { SlidersHorizontal } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { addFocusArea, activateFocusArea, listFocusAreas } from '../lib/oracle';
import { Button, Card, ClearableInput, EmptyNote, ErrorNote, Skeleton } from './ui';

export default function FocusManagement() {
  const [focuses, setFocuses] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<string | null>(null);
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
                <button
                  key={focusName}
                  type="button"
                  aria-pressed={active === focusName}
                  disabled={activating !== null}
                  onClick={() => activate(focusName)}
                  className={`inline-flex min-h-11 w-full items-center justify-start rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    active === focusName
                      ? 'bg-primary text-primary-foreground hover:bg-primary-dark'
                      : 'border border-border bg-surface hover:bg-surface-muted'
                  }`}
                >
                  {focusName}
                </button>
              ))}
            </div>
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
    </Card>
  );
}
