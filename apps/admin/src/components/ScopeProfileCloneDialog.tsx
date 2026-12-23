import { useState } from 'react';
import { X } from 'lucide-react';
import { cloneProfile, type ScopeProfile } from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
import {
  Badge,
  Button,
  ClearableInput,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
} from './ui';

interface ScopeProfileCloneDialogProps {
  source: ScopeProfile;
  onClose: () => void;
  onCloned: (profile: ScopeProfile) => void;
}

export default function ScopeProfileCloneDialog({
  source,
  onClose,
  onCloned,
}: ScopeProfileCloneDialogProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const value = name.trim();
    if (!value || saving) return;

    setSaving(true);
    setError('');
    try {
      const profile = await cloneProfile(source.name, { name: value });
      onCloned(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clone the scope profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent showCloseButton={false} aria-label="Clone scope profile" className="w-lg">
        <DialogHeader className="flex-row items-start justify-between gap-3">
          <div className="min-w-0">
            <DialogTitle>Clone profile</DialogTitle>
            <DialogDescription className="break-words">
              Cloned from: {profileLabel(source.name, [source])}
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close clone dialog"
            onClick={onClose}
            disabled={saving}
          >
            <X aria-hidden className="h-5 w-5" />
          </Button>
        </DialogHeader>

        <div>
          <label className="block">
            <span className="text-sm font-medium">Profile name</span>
            <ClearableInput
              value={name}
              onChange={setName}
              placeholder="New profile name"
              aria-label="Profile name"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  void submit();
                }
              }}
              disabled={saving}
              className="mt-1"
            />
          </label>
          {error && (
            <div className="mt-2">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Scope preview</h3>
          <p className="break-words whitespace-pre-wrap text-sm text-muted">{source.scope_text}</p>
          <div className="flex flex-wrap gap-2">
            {source.in_scope.map((item) => (
              <Badge key={item} tone="success">
                {item}
              </Badge>
            ))}
            {source.out_of_scope.map((item) => (
              <Badge key={item} tone="neutral">
                {item}
              </Badge>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={saving}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => void submit()}
            disabled={saving || !name.trim()}
            className="w-full sm:w-auto"
          >
            {saving ? 'Cloning…' : 'Clone profile'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
