import { useEffect, useState } from 'react';
import {
  Button,
  ClearableInput,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
  Select,
  Textarea,
} from './ui';
import {
  convertImprovements,
  type ConversionResponse,
  type Improvement,
  type Priority,
} from '../lib/improvements';
import { getBacklog } from '../lib/helios';

export interface ConversionEpicOption {
  identifier: string;
  title: string;
}

interface ImprovementConversionDialogProps {
  improvements: Improvement[];
  existingEpics?: ConversionEpicOption[];
  onClose: () => void;
  onConverted: (result: ConversionResponse) => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'P0', label: 'P0 - Critical' },
  { value: 'P1', label: 'P1 - High' },
  { value: 'P2', label: 'P2 - Medium' },
  { value: 'P3', label: 'P3 - Low' },
];

function epicsFromBacklog(items: Awaited<ReturnType<typeof getBacklog>>): ConversionEpicOption[] {
  const byId = new Map(items.map((item) => [item.identifier, item]));
  const ids = new Set<string>();
  for (const item of items) {
    if (item.labels?.some((label) => /^epic$/i.test(label) || /^type:epic$/i.test(label))) {
      ids.add(item.identifier);
    }
    if (item.parent) ids.add(item.parent);
  }
  return [...ids]
    .map((identifier) => ({ identifier, title: byId.get(identifier)?.title ?? identifier }))
    .sort((a, b) => a.identifier.localeCompare(b.identifier));
}

export default function ImprovementConversionDialog({
  improvements,
  existingEpics,
  onClose,
  onConverted,
}: ImprovementConversionDialogProps) {
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [epicTitle, setEpicTitle] = useState('');
  const [epicDescription, setEpicDescription] = useState('');
  const [epics, setEpics] = useState<ConversionEpicOption[]>(existingEpics ?? []);
  const [selectedEpicId, setSelectedEpicId] = useState('');
  const [items, setItems] = useState(() =>
    improvements.map((improvement) => ({
      id: improvement.id,
      originalTitle: improvement.title,
      title: improvement.title,
      priority: improvement.priority,
    }))
  );
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingEpics) {
      setEpics(existingEpics);
      return;
    }
    let active = true;
    getBacklog()
      .then((backlog) => {
        if (active) setEpics(epicsFromBacklog(backlog));
      })
      .catch(() => {
        if (active) setEpics([]);
      });
    return () => {
      active = false;
    };
  }, [existingEpics]);

  const updateItem = (id: string, patch: Partial<{ title: string; priority: Priority }>) => {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const submit = async () => {
    if (converting) return;
    setConverting(true);
    setError(null);
    try {
      const result = await convertImprovements({
        improvement_ids: items.map((item) => item.id),
        create_epic: mode === 'new',
        ...(mode === 'new'
          ? { new_epic_title: epicTitle.trim(), new_epic_description: epicDescription.trim() }
          : { existing_epic_id: selectedEpicId }),
        stories: items.map((item) => ({
          improvement_id: item.id,
          title: item.title,
          priority: item.priority,
        })),
      });
      onConverted(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to convert improvements.');
    } finally {
      setConverting(false);
    }
  };

  const epicOptions = [
    { value: '', label: 'Select an epic' },
    ...epics.map((epic) => ({
      value: epic.identifier,
      label: `${epic.identifier} — ${epic.title}`,
    })),
  ];

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !converting) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-label="Convert improvements to epic"
        className="w-full sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>Convert to Epic</DialogTitle>
          <DialogDescription className="break-words">
            Convert the selected approved improvements into an epic with stories.
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-4">
          <section aria-label="Selected improvements" className="min-w-0">
            <h3 className="mb-2 break-words text-sm font-semibold">Selected improvements</h3>
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="min-w-0 rounded-lg border border-border bg-surface/40 p-3"
                >
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
                    <label className="block min-w-0">
                      <span className="text-xs font-medium text-muted">Title</span>
                      <ClearableInput
                        value={item.title}
                        onChange={(title) => updateItem(item.id, { title })}
                        aria-label={`Title for ${item.originalTitle}`}
                        disabled={converting}
                        className="mt-1"
                      />
                    </label>
                    <label className="block min-w-0">
                      <span className="text-xs font-medium text-muted">Priority</span>
                      <Select
                        value={item.priority}
                        onChange={(priority) =>
                          updateItem(item.id, { priority: priority as Priority })
                        }
                        options={PRIORITY_OPTIONS}
                        aria-label={`Priority for ${item.originalTitle}`}
                        disabled={converting}
                        className="mt-1 w-full"
                      />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <fieldset className="min-w-0 space-y-2" disabled={converting}>
            <legend className="text-sm font-semibold">Epic option</legend>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="epic-option"
                value="new"
                checked={mode === 'new'}
                onChange={() => setMode('new')}
                disabled={converting}
              />
              <span>Create new epic</span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="epic-option"
                value="existing"
                checked={mode === 'existing'}
                onChange={() => setMode('existing')}
                disabled={converting}
              />
              <span>Use existing epic</span>
            </label>
          </fieldset>

          {mode === 'new' ? (
            <div className="min-w-0 space-y-3">
              <label className="block min-w-0">
                <span className="text-sm font-medium">Epic title</span>
                <ClearableInput
                  value={epicTitle}
                  onChange={setEpicTitle}
                  placeholder="New epic title"
                  aria-label="Epic title"
                  disabled={converting}
                  className="mt-1"
                />
              </label>
              <label className="block min-w-0">
                <span className="text-sm font-medium">Epic description</span>
                <Textarea
                  value={epicDescription}
                  onChange={setEpicDescription}
                  placeholder="Describe the epic"
                  aria-label="Epic description"
                  disabled={converting}
                  className="mt-1"
                />
              </label>
            </div>
          ) : (
            <label className="block min-w-0">
              <span className="text-sm font-medium">Existing epic</span>
              <Select
                value={selectedEpicId}
                onChange={setSelectedEpicId}
                options={epicOptions}
                aria-label="Existing epic"
                disabled={converting}
                className="mt-1 w-full"
              />
            </label>
          )}

          {error && <ErrorNote>{error}</ErrorNote>}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={converting}
            className="min-h-11 w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={converting}
            className="min-h-11 w-full sm:w-auto"
          >
            {converting ? 'Converting…' : 'Convert'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
