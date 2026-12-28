import { useId, useState, type FormEvent } from 'react';
import { useOptionalActiveProfile } from '../lib/activeProfile';
import {
  createImprovement,
  type Improvement,
  type ImprovementCreate,
  type Priority,
  type Scope,
} from '../lib/improvements';
import { Button, ErrorNote, Input, Select, Textarea } from './ui';

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'P0', label: 'P0 - Critical' },
  { value: 'P1', label: 'P1 - High' },
  { value: 'P2', label: 'P2 - Medium' },
  { value: 'P3', label: 'P3 - Low' },
];

const SCOPE_OPTIONS: { value: Scope; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'home', label: 'Home' },
  { value: 'vimalmenon', label: 'Vimal Menon' },
];

interface FormErrors {
  title?: string;
  description?: string;
  acceptance_criteria?: string;
  category?: string;
  evidence?: string;
}

export interface ImprovementProposalFormProps {
  proposer?: string;
  onCancel?: () => void;
  onSubmitted?: (improvement: Improvement) => void;
}

export default function ImprovementProposalForm({
  proposer,
  onCancel,
  onSubmitted,
}: ImprovementProposalFormProps = {}) {
  const activeProfile = useOptionalActiveProfile();
  const resolvedProposer = proposer?.trim() || activeProfile?.activeProfile?.trim() || 'admin';

  const titleId = useId();
  const titleErrorId = `${titleId}-error`;
  const descriptionId = useId();
  const descriptionErrorId = `${descriptionId}-error`;
  const criteriaId = useId();
  const criteriaErrorId = `${criteriaId}-error`;
  const priorityId = useId();
  const categoryId = useId();
  const categoryHintId = `${categoryId}-hint`;
  const categoryErrorId = `${categoryId}-error`;
  const scopeId = useId();
  const evidenceId = useId();
  const evidenceErrorId = `${evidenceId}-error`;
  const proposerId = useId();
  const proposerHintId = `${proposerId}-hint`;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [acceptanceCriteria, setAcceptanceCriteria] = useState('');
  const [priority, setPriority] = useState<Priority>('P2');
  const [category, setCategory] = useState('');
  const [scope, setScope] = useState<Scope>('admin');
  const [evidence, setEvidence] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!title.trim()) next.title = 'Title is required.';
    if (!description.trim()) next.description = 'Description is required.';
    if (!acceptanceCriteria.trim()) {
      next.acceptance_criteria = 'Acceptance criteria are required.';
    }
    if (!category.trim()) next.category = 'Category is required.';
    if (!evidence.trim()) next.evidence = 'Evidence is required.';
    return next;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    setApiError('');
    if (Object.keys(nextErrors).length > 0) return;

    const payload: ImprovementCreate = {
      title: title.trim(),
      description: description.trim(),
      acceptance_criteria: acceptanceCriteria.trim(),
      priority,
      category: category.trim(),
      scope,
      evidence: evidence.trim(),
      proposer: resolvedProposer,
    };

    setSubmitting(true);
    try {
      const created = await createImprovement(payload);
      onSubmitted?.(created);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to submit improvement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="flex min-w-0 flex-col gap-3"
      noValidate
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={titleId} className="text-sm font-medium text-foreground">
            Title
          </label>
          <Input
            id={titleId}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Short summary of the improvement"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? titleErrorId : undefined}
            disabled={submitting}
            className="mt-1 w-full"
          />
          {errors.title && (
            <p id={titleErrorId} role="alert" className="mt-1 break-words text-xs text-danger">
              {errors.title}
            </p>
          )}
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={descriptionId} className="text-sm font-medium text-foreground">
            Description
          </label>
          <Textarea
            id={descriptionId}
            value={description}
            onChange={setDescription}
            rows={3}
            placeholder="What should be improved and why"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? descriptionErrorId : undefined}
            disabled={submitting}
            className="mt-1"
          />
          {errors.description && (
            <p
              id={descriptionErrorId}
              role="alert"
              className="mt-1 break-words text-xs text-danger"
            >
              {errors.description}
            </p>
          )}
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={criteriaId} className="text-sm font-medium text-foreground">
            Acceptance criteria
          </label>
          <Textarea
            id={criteriaId}
            value={acceptanceCriteria}
            onChange={setAcceptanceCriteria}
            rows={3}
            placeholder="Given/When/Then acceptance criteria"
            aria-invalid={Boolean(errors.acceptance_criteria)}
            aria-describedby={errors.acceptance_criteria ? criteriaErrorId : undefined}
            disabled={submitting}
            className="mt-1"
          />
          {errors.acceptance_criteria && (
            <p id={criteriaErrorId} role="alert" className="mt-1 break-words text-xs text-danger">
              {errors.acceptance_criteria}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <Select
            id={priorityId}
            label="Priority"
            value={priority}
            onChange={(value) => setPriority(value as Priority)}
            options={PRIORITY_OPTIONS}
            disabled={submitting}
            className="w-full"
          />
        </div>

        <div className="min-w-0">
          <Select
            id={scopeId}
            label="Scope"
            value={scope}
            onChange={(value) => setScope(value as Scope)}
            options={SCOPE_OPTIONS}
            disabled={submitting}
            className="w-full"
          />
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={categoryId} className="text-sm font-medium text-foreground">
            Category
          </label>
          <Input
            id={categoryId}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="e.g. Testing or a new category"
            aria-invalid={Boolean(errors.category)}
            aria-describedby={
              errors.category ? `${categoryHintId} ${categoryErrorId}` : categoryHintId
            }
            disabled={submitting}
            className="mt-1 w-full"
          />
          <p id={categoryHintId} className="mt-1 break-words text-xs text-muted">
            New categories are accepted and created automatically.
          </p>
          {errors.category && (
            <p id={categoryErrorId} role="alert" className="mt-1 break-words text-xs text-danger">
              {errors.category}
            </p>
          )}
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={evidenceId} className="text-sm font-medium text-foreground">
            Evidence
          </label>
          <Textarea
            id={evidenceId}
            value={evidence}
            onChange={setEvidence}
            rows={3}
            placeholder="Links, metrics, or rationale supporting the improvement"
            aria-invalid={Boolean(errors.evidence)}
            aria-describedby={errors.evidence ? evidenceErrorId : undefined}
            disabled={submitting}
            className="mt-1"
          />
          {errors.evidence && (
            <p id={evidenceErrorId} role="alert" className="mt-1 break-words text-xs text-danger">
              {errors.evidence}
            </p>
          )}
        </div>

        <div className="min-w-0 sm:col-span-2">
          <label htmlFor={proposerId} className="text-sm font-medium text-foreground">
            Proposer
          </label>
          <Input
            id={proposerId}
            value={resolvedProposer}
            readOnly
            aria-readonly="true"
            aria-describedby={proposerHintId}
            className="mt-1 w-full bg-surface-muted"
          />
          <p id={proposerHintId} className="mt-1 break-words text-xs text-muted">
            Auto-filled from the active profile.
          </p>
        </div>
      </div>

      {apiError && <ErrorNote>{apiError}</ErrorNote>}

      <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        <Button variant="primary" type="submit" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? 'Submitting…' : 'Submit improvement'}
        </Button>
      </div>
    </form>
  );
}
