import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

import { Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton } from '../components/ui';
import {
  createWorkflowStep,
  deleteWorkflowStep,
  listWorkflowSteps,
  updateWorkflowStep,
  type WorkflowStep,
} from '../lib/workflowSteps';

const inputClass =
  'w-full rounded-card border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none';

export default function WorkflowStepsPage() {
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
    <>
      <PageHeader
        title="Workflow Steps"
        description="Configure the actions performed at each step of the YouTube script workflow."
      />

      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="mt-6 space-y-6">
        <Card as="section">
          <h3 className="text-lg font-semibold">
            {editingStepId ? 'Edit workflow step' : 'Add workflow step'}
          </h3>

          <form className="mt-4 space-y-3" onSubmit={(event) => void submit(event)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Name</span>
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Step name"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Purpose</span>
                <input
                  value={purpose}
                  onChange={(event) => setPurpose(event.target.value)}
                  placeholder="What this step does"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Outputs</span>
                <input
                  value={outputs}
                  onChange={(event) => setOutputs(event.target.value)}
                  placeholder="Comma-separated outputs"
                  className={inputClass}
                />
              </label>

              <label className="block text-sm">
                <span className="mb-1 block font-medium">Order</span>
                <input
                  required
                  type="number"
                  step="1"
                  value={order}
                  onChange={(event) => setOrder(event.target.value)}
                  className={inputClass}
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
    </>
  );
}
