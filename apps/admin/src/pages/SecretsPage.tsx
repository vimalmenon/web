import { useEffect, useState, type FormEvent } from 'react';
import { EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import {
  createSecret,
  deleteSecret,
  listSecrets,
  rotateSecret,
  type SecretMetadata,
} from '../lib/api';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function SecretsPage() {
  const [secrets, setSecrets] = useState<SecretMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [busyName, setBusyName] = useState<string | null>(null);
  const [rotateError, setRotateError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setLoadError(null);
    try {
      setSecrets(await listSecrets());
    } catch (error) {
      setLoadError(errorMessage(error, 'Failed to load secrets.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      await createSecret(name.trim(), value);
      setName('');
      setValue('');
      await load();
    } catch (error) {
      setCreateError(errorMessage(error, 'Failed to create secret.'));
    } finally {
      setCreating(false);
    }
  }

  async function handleRotate(secretName: string) {
    setBusyName(secretName);
    setRotateError(null);
    try {
      await rotateSecret(secretName);
      await load();
    } catch (error) {
      setRotateError(errorMessage(error, 'Failed to rotate secret.'));
    } finally {
      setBusyName(null);
    }
  }

  async function handleDelete(secretName: string) {
    setBusyName(secretName);
    setDeleteError(null);
    try {
      await deleteSecret(secretName);
      await load();
    } catch (error) {
      setDeleteError(errorMessage(error, 'Failed to delete secret.'));
    } finally {
      setBusyName(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Secrets"
        description="Browse secret metadata, create new secrets, and rotate or delete them."
      />
      {createError && <ErrorNote>{createError}</ErrorNote>}
      {rotateError && <ErrorNote>{rotateError}</ErrorNote>}
      {deleteError && <ErrorNote>{deleteError}</ErrorNote>}
      <form className="mt-4 space-y-3" onSubmit={(event) => void handleCreate(event)}>
        <label className="block text-sm font-medium" htmlFor="secret-name">
          Secret name
        </label>
        <input
          id="secret-name"
          className="min-h-11 w-full rounded border border-border bg-surface px-3 text-sm"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label className="block text-sm font-medium" htmlFor="secret-value">
          Secret value
        </label>
        <input
          id="secret-value"
          type="password"
          className="min-h-11 w-full rounded border border-border bg-surface px-3 text-sm"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <button
          type="submit"
          disabled={creating}
          className="min-h-11 w-full rounded bg-primary px-4 text-sm text-primary-foreground sm:w-auto"
        >
          {creating ? 'Creating…' : 'Create secret'}
        </button>
      </form>
      {loading ? (
        <Skeleton rows={3} label="Loading secrets" />
      ) : loadError ? (
        <ErrorNote onRetry={() => void load()}>Could not load secrets: {loadError}</ErrorNote>
      ) : secrets.length === 0 ? (
        <EmptyNote>No secrets yet.</EmptyNote>
      ) : (
        <ul className="mt-4 space-y-2">
          {secrets.map((secret) => (
            <li
              key={secret.name}
              className="flex flex-col gap-2 rounded border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="break-words font-medium">{secret.name}</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="min-h-11 rounded border border-border px-3 text-sm"
                  aria-label={`Rotate ${secret.name}`}
                  disabled={busyName === secret.name}
                  onClick={() => void handleRotate(secret.name)}
                >
                  Rotate
                </button>
                <button
                  type="button"
                  className="min-h-11 rounded border border-border px-3 text-sm"
                  aria-label={`Delete ${secret.name}`}
                  disabled={busyName === secret.name}
                  onClick={() => void handleDelete(secret.name)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
