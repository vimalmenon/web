import { useId, useState, type FormEvent } from 'react';
import { Button, Card, Input, ScopeField, Select } from './ui';
import {
  FEATURE_STATUSES,
  createFeature,
  type FeatureCatalogEntry,
  type FeatureFormPayload,
} from '../lib/features';

export interface FeatureFormProps {
  initial?: Partial<FeatureCatalogEntry>;
  create?: typeof createFeature;
  onSaved?: (feature: FeatureCatalogEntry) => void;
}

export default function FeatureForm({
  initial,
  create = createFeature,
  onSaved,
}: FeatureFormProps = {}) {
  const keyId = useId();
  const nameId = useId();
  const descriptionId = useId();
  const agentId = useId();

  const [key, setKey] = useState(initial?.key ?? '');
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [owningAgent, setOwningAgent] = useState(initial?.owning_agent ?? '');
  const [status, setStatus] = useState(initial?.status ?? 'live');
  const [scope, setScope] = useState(initial?.scope ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<FeatureCatalogEntry | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const trimmedKey = key.trim();
    if (!trimmedKey) {
      setError('Feature key is required.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSaved(null);
    try {
      const payload: FeatureFormPayload = {
        key: trimmedKey,
        name: name.trim() || trimmedKey,
        description: description.trim(),
        owning_agent: owningAgent.trim(),
        status,
      };
      const trimmedScope = scope.trim();
      if (trimmedScope) payload.scope = trimmedScope;
      const result = await create(payload);
      setSaved(result);
      onSaved?.(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the feature.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="min-w-0">
      <form onSubmit={(event) => void submit(event)} className="flex min-w-0 flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={keyId} className="text-sm font-medium text-foreground">
              Feature key
            </label>
            <Input
              id={keyId}
              value={key}
              onChange={(event) => setKey(event.target.value)}
              className="mt-1 w-full"
              placeholder="e.g. billing"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor={nameId} className="text-sm font-medium text-foreground">
              Feature name
            </label>
            <Input
              id={nameId}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full"
              placeholder="e.g. Billing"
            />
          </div>
        </div>

        <div className="min-w-0">
          <label htmlFor={descriptionId} className="text-sm font-medium text-foreground">
            Description
          </label>
          <Input
            id={descriptionId}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="mt-1 w-full"
            placeholder="What the feature does"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor={agentId} className="text-sm font-medium text-foreground">
              Owning agent
            </label>
            <Input
              id={agentId}
              value={owningAgent}
              onChange={(event) => setOwningAgent(event.target.value)}
              className="mt-1 w-full"
              placeholder="e.g. Product Owner"
            />
          </div>
          <div className="min-w-0">
            <Select
              label="Status"
              value={status}
              onChange={setStatus}
              options={FEATURE_STATUSES}
              className="mt-1 w-full sm:w-full"
            />
          </div>
        </div>

        <ScopeField
          label="Scope"
          optional
          value={scope}
          onChange={setScope}
          placeholder="Optional scope"
          helperText="Leave blank to save the feature without a scope."
          className="min-w-0"
        />

        {error && (
          <p role="alert" className="break-words text-sm text-danger">
            {error}
          </p>
        )}
        {saved && (
          <p role="status" className="break-words text-sm text-success-dark">
            Saved feature {saved.name || saved.key}.
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            className="min-h-11 w-full sm:w-auto"
          >
            {submitting ? 'Saving…' : 'Create feature'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
