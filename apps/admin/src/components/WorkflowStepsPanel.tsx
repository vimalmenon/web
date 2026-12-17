import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

import { Badge, Button, Card, EmptyNote, ErrorNote, Input, Skeleton } from './ui';
import {
  createWorkflowStep,
  deleteWorkflowStep,
  listWorkflowSteps,
  updateWorkflowStep,
  type WorkflowStep,
} from '../lib/workflowSteps';

export default function WorkflowStepsPanel() {
  const [steps, setSteps] = useState<WorkflowStep[] | null>(null);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [outputs, setOutputs] = useState('');
  const [researchOnly, setResearchOnly] = useState<boolean>(false);
  const [order, setOrder] = useState('0');
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    void listWorkflowSteps()
      .then((result) => {
        if (active) setSteps(result);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Could not load workflow steps.');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const clearForm = () => {
    setName('');
    setPurpose('');
    setOutputs('');
    setResearchOnly(false);
    setOrder('0');
    setEditingStepId(null);
  };

  const refresh = async () => {
    setSteps(await listWorkflowSteps());
  };

  const editStep = (step: WorkflowStep) => {
    setName(step.name);
    setPurpose(step.purpose);
    setOutputs(step.outputs.join(', '));
    setResearchOnly(step.research_only);
    setOrder(String(step.order));
    setEditingStepId(step.id);
    setError('');
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedOrder = Number.parseInt(order, 10);

    if (Number.isNaN(parsedOrder)) {
      setError('Order must be an integer.');
      return;
    }

    const input = {
      name: name.trim(),
      purpose: purpose.trim(),
      outputs: outputs
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value !== ''),
      research_only: researchOnly,
      order: parsedOrder,
    };

    setBusy(true);
    setError('');

    try {
      if (editingStepId) {
        await updateWorkflowStep(editingStepId, input);
      } else {
        await createWorkflowStep(input);
      }
      clearForm();
      await refresh();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Could not save the workflow step.');
    } finally {
      setBusy(false);
    }
  };

  const removeStep = async (step: WorkflowStep) => {
    if (!window.confirm(`Delete workflow step "${step.name}"?`)) return;

    setBusy(true);
    setError('');

    try {
      await deleteWorkflowStep(step.id);
      await refresh();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the workflow step.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <p className="text-sm text-muted">
        Steps run in order and drive script generation. {steps ? steps.length : '…'} configured.
      </p>

      <div className="mt-6 space-y-6">
        <Card as="section">
          <h3 className="text-lg font-semibold">
            {editingStepId ? 'Edit workflow step' : 'Add workflow step'}
          </h3>

          <form className="mt-4 space-y-3" onSubmit={(event) => void submit(event)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Name</span>
                <Input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Step name"
                  className="w-full"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Purpose</span>
                <Input
                  value={purpose}
                  onChange={(event) => setPurpose(event.target.value)}
                  placeholder="What this step does"
                  className="w-full"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Outputs</span>
                <Input
                  value={outputs}
                  onChange={(event) => setOutputs(event.target.value)}
                  placeholder="Comma-separated outputs"
                  className="w-full"
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Order</span>
                <Input
                  required
                  type="number"
                  step="1"
                  value={order}
                  onChange={(event) => setOrder(event.target.value)}
                  className="w-full"
                />
              </label>
            </div>

            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={researchOnly}
                onChange={(event) => setResearchOnly(event.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              Research-only step
            </label>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" variant="primary" disabled={busy} className="w-full sm:w-auto">
                {editingStepId ? 'Save changes' : 'Add step'}
              </Button>
              {editingStepId && (
                <Button
                  variant="outline"
                  onClick={clearForm}
                  disabled={busy}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>

        {steps === null ? (
          <Skeleton />
        ) : steps.length === 0 ? (
          <EmptyNote>No workflow steps have been configured yet.</EmptyNote>
        ) : (
          <div className="space-y-3">
            {steps.map((step) => (
              <Card as="article" key={step.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="break-words font-medium">{step.name}</p>
                      {step.research_only && <Badge tone="warning">research-only</Badge>}
                      <span className="text-xs text-muted">order {step.order}</span>
                    </div>

                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">
                      {step.purpose || 'No purpose provided.'}
                    </p>

                    {step.outputs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {step.outputs.map((output) => (
                          <Badge key={output} tone="neutral">
                            {output}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => editStep(step)}
                      disabled={busy}
                      className="w-full sm:w-auto"
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void removeStep(step)}
                      disabled={busy}
                      aria-label={`Delete ${step.name}`}
                      className="w-full text-danger sm:w-auto"
                    >
                      <Trash2 aria-hidden className="h-4 w-4" />
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// WorkflowStepsPanel.tsx (audit 2026-12-18). Contrast failures:
// - `border-border` #e2e8f0 on `bg-surface` #ffffff = 1.23:1 (< 3:1 UI
//   boundary) for Card surfaces and outline buttons; checkbox border-border
//   also fails the 3:1 non-text boundary despite focus:ring-primary.
// - `text-muted` #64748b on `bg-background` #f3f7fa = 4.42:1 (< 4.5:1) for the
//   component description when rendered on the page background (4.76:1 inside
//   a white Card).
// Passing: text-danger #b91c1c on bg-surface 6.47:1, text-foreground 17.85:1,
// text-muted on bg-surface 4.76:1, Badge tone text >= 4.68:1.
// Colour-only signalling: none found — research-only/status Badges render text
// labels; Delete has an aria-label plus visible text.
