import { useState } from 'react';
import { X } from 'lucide-react';
import { createProfile, updateProfile, type ScopeProfile } from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
import { EMPTY_INTENT, extractErrors, joinList, parseList } from './scopeProfileEditorHelpers';
import { ScopeProfileFormFields } from './ScopeProfileFormFields';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  ErrorNote,
} from './ui';

interface ScopeProfileEditorProps {
  profile: ScopeProfile | null;
  onClose: () => void;
  onSaved: (profile: ScopeProfile) => void | Promise<void>;
}

export default function ScopeProfileEditor({ profile, onClose, onSaved }: ScopeProfileEditorProps) {
  const isEdit = profile !== null;
  const [name, setName] = useState(profile?.name ?? '');
  const [label, setLabel] = useState(profile?.label ?? '');
  const [scopeText, setScopeText] = useState(profile?.scope_text ?? '');
  const [inScopeText, setInScopeText] = useState(joinList(profile?.in_scope ?? []));
  const [outOfScopeText, setOutOfScopeText] = useState(joinList(profile?.out_of_scope ?? []));
  const businessIntent = profile?.business_intent ?? EMPTY_INTENT;
  const [intent, setIntent] = useState(() => ({
    product: businessIntent.product,
    audience: businessIntent.audience,
    goals: joinList(businessIntent.goals),
    outcomes: joinList(businessIntent.outcomes),
  }));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      const intentField = field.startsWith('business_intent.');
      if (!(field in current) && !(intentField && current.business_intent)) return current;
      const next = { ...current };
      delete next[field];
      if (intentField) delete next.business_intent;
      return next;
    });
  };

  const draft = {
    name: name.trim(),
    label: label.trim(),
    scope_text: scopeText.trim(),
    in_scope: parseList(inScopeText),
    out_of_scope: parseList(outOfScopeText),
    business_intent: {
      product: intent.product.trim(),
      audience: intent.audience.trim(),
      goals: parseList(intent.goals),
      outcomes: parseList(intent.outcomes),
    },
  };
  const unchanged =
    isEdit &&
    profile !== null &&
    draft.label === profile.label.trim() &&
    draft.scope_text === profile.scope_text.trim() &&
    draft.in_scope.join('\n') === profile.in_scope.join('\n') &&
    draft.out_of_scope.join('\n') === profile.out_of_scope.join('\n') &&
    draft.business_intent.product === businessIntent.product.trim() &&
    draft.business_intent.audience === businessIntent.audience.trim() &&
    joinList(draft.business_intent.goals) === joinList(businessIntent.goals) &&
    joinList(draft.business_intent.outcomes) === joinList(businessIntent.outcomes);

  const submit = async () => {
    if (saving) return;
    if (!isEdit && !draft.name) {
      setFieldErrors({ name: ['Profile name is required.'] });
      setFormError('');
      return;
    }
    if (unchanged) return;
    if (!draft.scope_text) {
      setFieldErrors({ scope_text: ['Scope description cannot be empty.'] });
      setFormError('');
      return;
    }

    setSaving(true);
    setFieldErrors({});
    setFormError('');
    try {
      const { name: profileName, ...fields } = draft;
      const saved = profile
        ? await updateProfile(profile.name, fields)
        : await createProfile({ name: profileName, ...fields });
      await onSaved(saved);
    } catch (err) {
      const next = extractErrors(err);
      setFieldErrors(next.fieldErrors);
      setFormError(next.formError);
    } finally {
      setSaving(false);
    }
  };

  const saveDisabled = saving || (!isEdit && !draft.name) || unchanged;
  const title = profile ? `Edit ${profileLabel(profile.name, [profile])}` : 'New scope profile';

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogContent showCloseButton={false} className="w-2xl">
        <DialogHeader className="flex-row items-start justify-between gap-3">
          <div className="min-w-0">
            <DialogTitle className="break-words">{title}</DialogTitle>
            <DialogDescription className="mt-1 break-words">
              {isEdit
                ? 'Update this scope profile. Activation stays manual.'
                : 'Create a named scope profile. The name cannot be changed later.'}
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close scope profile editor"
            onClick={onClose}
            disabled={saving}
          >
            <X aria-hidden className="h-5 w-5" />
          </Button>
        </DialogHeader>

        {formError && (
          <ErrorNote>
            <span className="break-words">{formError}</span>
          </ErrorNote>
        )}

        <ScopeProfileFormFields
          isEdit={isEdit}
          name={name}
          label={label}
          scopeText={scopeText}
          inScopeText={inScopeText}
          outOfScopeText={outOfScopeText}
          intent={intent}
          fieldErrors={fieldErrors}
          saving={saving}
          setName={setName}
          setLabel={setLabel}
          setScopeText={setScopeText}
          setInScopeText={setInScopeText}
          setOutOfScopeText={setOutOfScopeText}
          setIntent={setIntent}
          clearFieldError={clearFieldError}
        />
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
            disabled={saveDisabled}
            className="w-full sm:w-auto"
          >
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create profile'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
