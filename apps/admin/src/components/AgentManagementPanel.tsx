import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AGENT_PROFILES,
  agentDescendantIds,
  buildAgentHierarchy,
  deleteAgentRegistryRecord,
  listAgentRegistryRecords,
  parseResponsibilities,
  saveAgentRegistryRecord,
  validateAgentDraft,
  type AgentDraft,
  type AgentHierarchyNode,
  type AgentRegistryRecord,
} from '../lib/agentRegistry';
import { profileLabel } from '../lib/profileLabels';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyNote,
  ErrorNote,
  Input,
  Select,
  Skeleton,
  Textarea,
} from './ui';

interface EditorState {
  mode: 'create' | 'edit';
  record: AgentRegistryRecord | null;
}

const EMPTY_DRAFT: AgentDraft = {
  agent_id: '',
  name: '',
  role: '',
  responsibilities: '',
  parent_id: null,
  profile_enabled: [...AGENT_PROFILES],
};

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

function HierarchyBranch({
  node,
  onEdit,
  onDelete,
}: {
  node: AgentHierarchyNode;
  onEdit: (record: AgentRegistryRecord) => void;
  onDelete: (record: AgentRegistryRecord) => void;
}) {
  const { record, children } = node;
  return (
    <li className="min-w-0">
      <Card className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h4 className="break-words font-semibold">{record.name}</h4>
            <p className="mt-1 break-words text-sm text-muted">{record.role}</p>
            <p className="mt-1 break-words text-xs text-muted">
              ID: {record.agent_id}
              {record.parent_id ? ` · Reports to ${record.parent_id}` : ' · Top level'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {record.profile_enabled.map((profile) => (
                <Badge key={profile}>{profileLabel(profile)}</Badge>
              ))}
              {record.lessons_enabled ? <Badge tone="primary">Lessons on</Badge> : null}
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Button
              size="sm"
              onClick={() => onEdit(record)}
              aria-label={`Edit ${record.name}`}
              className="justify-center"
            >
              Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDelete(record)}
              aria-label={`Delete ${record.name}`}
              className="justify-center"
            >
              Delete
            </Button>
          </div>
        </div>
      </Card>
      {children.length > 0 ? (
        <ul className="ml-2 mt-2 space-y-2 border-l border-border pl-2 sm:ml-4 sm:pl-4">
          {children.map((child) => (
            <HierarchyBranch
              key={child.record.agent_id}
              node={child}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export default function AgentManagementPanel({
  loadRecords = listAgentRegistryRecords,
  saveRecord = saveAgentRegistryRecord,
  deleteRecord = deleteAgentRegistryRecord,
}: {
  loadRecords?: typeof listAgentRegistryRecords;
  saveRecord?: typeof saveAgentRegistryRecord;
  deleteRecord?: typeof deleteAgentRegistryRecord;
} = {}) {
  const [records, setRecords] = useState<AgentRegistryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [draft, setDraft] = useState<AgentDraft>(EMPTY_DRAFT);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AgentRegistryRecord | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setRecords(await loadRecords());
    } catch (error) {
      setLoadError(errorMessage(error, 'Failed to load the agent registry.'));
    } finally {
      setLoading(false);
    }
  }, [loadRecords]);

  useEffect(() => {
    void load();
  }, [load]);

  const hierarchy = useMemo(() => buildAgentHierarchy(records), [records]);

  const openCreate = () => {
    setDraft({ ...EMPTY_DRAFT, profile_enabled: [...AGENT_PROFILES] });
    setFormErrors([]);
    setStatus(null);
    setEditor({ mode: 'create', record: null });
  };

  const openEdit = (record: AgentRegistryRecord) => {
    setDraft({
      agent_id: record.agent_id,
      name: record.name,
      role: record.role,
      responsibilities: record.responsibilities.join('\n'),
      parent_id: record.parent_id,
      profile_enabled: [...record.profile_enabled],
    });
    setFormErrors([]);
    setStatus(null);
    setEditor({ mode: 'edit', record });
  };

  const closeEditor = () => {
    if (saving) return;
    setEditor(null);
    setFormErrors([]);
  };

  const parentOptions = useMemo(() => {
    const excluded =
      editor?.mode === 'edit' && editor.record
        ? agentDescendantIds(records, editor.record.agent_id)
        : new Set<string>();
    if (editor?.record) excluded.add(editor.record.agent_id);
    return [
      { value: '', label: 'No parent (top level)' },
      ...records
        .filter((record) => !excluded.has(record.agent_id))
        .map((record) => ({
          value: record.agent_id,
          label: `${record.name} (${record.agent_id})`,
        })),
    ];
  }, [editor, records]);

  const toggleProfile = (profile: string, checked: boolean) => {
    setDraft((current) => {
      const selected = new Set(current.profile_enabled);
      if (checked) selected.add(profile);
      else selected.delete(profile);
      return {
        ...current,
        profile_enabled: AGENT_PROFILES.filter((name) => selected.has(name)),
      };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor || saving) return;
    const errors = validateAgentDraft(records, draft, {
      isNew: editor.mode === 'create',
    });
    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    const payload: AgentRegistryRecord = {
      agent_id: draft.agent_id.trim().toLowerCase(),
      name: draft.name.trim(),
      role: draft.role.trim(),
      responsibilities: parseResponsibilities(draft.responsibilities),
      parent_id: draft.parent_id || null,
      profile_enabled: draft.profile_enabled,
      objectives: editor.record?.objectives ?? [],
      lessons_enabled: editor.record?.lessons_enabled ?? true,
    };

    setSaving(true);
    setFormErrors([]);
    try {
      const saved = await saveRecord(payload);
      const nextRecord: AgentRegistryRecord = saved ? { ...payload, ...saved } : payload;
      setRecords((current) => {
        const exists = current.some((record) => record.agent_id === nextRecord.agent_id);
        const next = exists
          ? current.map((record) => (record.agent_id === nextRecord.agent_id ? nextRecord : record))
          : [...current, nextRecord];
        return next.sort((a, b) => a.agent_id.localeCompare(b.agent_id));
      });
      setStatus(
        editor.mode === 'create' ? `Created ${nextRecord.name}.` : `Updated ${nextRecord.name}.`
      );
      setEditor(null);
    } catch (error) {
      setFormErrors([errorMessage(error, 'Failed to save the agent.')]);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    const target = deleteTarget;
    try {
      await deleteRecord(target.agent_id);
      setRecords((current) =>
        current
          .filter((record) => record.agent_id !== target.agent_id)
          .map((record) =>
            record.parent_id === target.agent_id
              ? { ...record, parent_id: target.parent_id }
              : record
          )
      );
      setStatus(`Deleted ${target.name}.`);
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(errorMessage(error, 'Failed to delete the agent.'));
    } finally {
      setDeleting(false);
    }
  };

  if (loading && records.length === 0) {
    return <Skeleton rows={5} label="Loading agent registry" />;
  }

  if (loadError && records.length === 0) {
    return <ErrorNote onRetry={() => void load()}>{loadError}</ErrorNote>;
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">Agent management</h2>
          <Badge tone="primary">{records.length} agents</Badge>
        </div>
        <Button variant="primary" onClick={openCreate} className="justify-center">
          Add agent
        </Button>
      </div>

      {status ? (
        <p role="status" aria-live="polite" className="break-words text-sm text-muted">
          {status}
        </p>
      ) : null}

      {loadError ? <ErrorNote onRetry={() => void load()}>{loadError}</ErrorNote> : null}

      {records.length === 0 ? (
        <EmptyNote>No agents registered yet. Add your first agent to get started.</EmptyNote>
      ) : (
        <section aria-label="Agent hierarchy" className="min-w-0">
          <h3 className="mb-2 text-base font-semibold">Hierarchy</h3>
          <ul className="min-w-0 space-y-3">
            {hierarchy.map((node) => (
              <HierarchyBranch
                key={node.record.agent_id}
                node={node}
                onEdit={openEdit}
                onDelete={(record) => {
                  setDeleteError(null);
                  setDeleteTarget(record);
                }}
              />
            ))}
          </ul>
        </section>
      )}

      {editor ? (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next) closeEditor();
          }}
        >
          <DialogContent
            showCloseButton={false}
            aria-label={editor.mode === 'create' ? 'Create agent' : 'Edit agent'}
            className="w-lg"
          >
            <DialogHeader>
              <DialogTitle>
                {editor.mode === 'create' ? 'Add agent' : `Edit ${editor.record?.name ?? 'agent'}`}
              </DialogTitle>
              <DialogDescription>
                Define the agent&apos;s identity, role, reporting parent and profile enablement.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={(event) => void handleSubmit(event)} className="min-w-0 space-y-3">
              <div className="min-w-0">
                <label htmlFor="agent-id" className="mb-1 block text-sm font-medium">
                  Agent ID
                </label>
                <Input
                  id="agent-id"
                  value={draft.agent_id}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, agent_id: event.target.value }))
                  }
                  placeholder="e.g. release-manager"
                  disabled={editor.mode === 'edit' || saving}
                  className="w-full"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="agent-name" className="mb-1 block text-sm font-medium">
                  Name
                </label>
                <Input
                  id="agent-name"
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, name: event.target.value }))
                  }
                  placeholder="Agent display name"
                  disabled={saving}
                  className="w-full"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="agent-role" className="mb-1 block text-sm font-medium">
                  Role
                </label>
                <Input
                  id="agent-role"
                  value={draft.role}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, role: event.target.value }))
                  }
                  placeholder="What this agent is responsible for"
                  disabled={saving}
                  className="w-full"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="agent-responsibilities" className="mb-1 block text-sm font-medium">
                  Responsibilities (one per line)
                </label>
                <Textarea
                  id="agent-responsibilities"
                  value={draft.responsibilities}
                  onChange={(value) =>
                    setDraft((current) => ({ ...current, responsibilities: value }))
                  }
                  rows={4}
                  placeholder="Own release approvals"
                  aria-label="Responsibilities"
                  disabled={saving}
                />
              </div>

              <Select
                label="Reports to"
                value={draft.parent_id ?? ''}
                onChange={(value) =>
                  setDraft((current) => ({ ...current, parent_id: value || null }))
                }
                options={parentOptions}
                disabled={saving}
              />

              <fieldset className="min-w-0">
                <legend className="text-sm font-medium">Profile enablement</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {AGENT_PROFILES.map((profile) => (
                    <label
                      key={profile}
                      className="inline-flex min-h-11 items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={draft.profile_enabled.includes(profile)}
                        onChange={(event) => toggleProfile(profile, event.target.checked)}
                        disabled={saving}
                        className="h-4 w-4 accent-primary"
                      />
                      <span>{profileLabel(profile)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {formErrors.length > 0 ? (
                <ErrorNote>
                  <ul className="list-disc space-y-1 pl-4">
                    {formErrors.map((error) => (
                      <li key={error} className="break-words">
                        {error}
                      </li>
                    ))}
                  </ul>
                </ErrorNote>
              ) : null}

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={closeEditor}
                  disabled={saving}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={saving}
                  className="w-full sm:w-auto"
                >
                  {saving ? 'Saving…' : editor.mode === 'create' ? 'Create agent' : 'Save changes'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      ) : null}

      {deleteTarget ? (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next && !deleting) setDeleteTarget(null);
          }}
        >
          <DialogContent showCloseButton={false} aria-label="Delete agent" className="w-lg">
            <DialogHeader>
              <DialogTitle>Delete agent</DialogTitle>
              <DialogDescription className="break-words">
                Delete {deleteTarget.name} ({deleteTarget.agent_id})? Its direct reports will be
                reparented to this agent&apos;s parent.
              </DialogDescription>
            </DialogHeader>
            {deleteError ? <ErrorNote>{deleteError}</ErrorNote> : null}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="w-full sm:w-auto"
              >
                {deleting ? 'Deleting…' : 'Delete agent'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
