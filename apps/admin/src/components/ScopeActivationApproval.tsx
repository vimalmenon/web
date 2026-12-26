import ScopeDiffView from './ScopeDiffView';
import { Badge, Button, Card, ErrorNote } from './ui';
import type { ScopeProfileActivationPreview } from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';

interface ScopeActivationApprovalProps {
  preview: ScopeProfileActivationPreview;
  confirming?: boolean;
  error?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ScopeActivationApproval({
  preview,
  confirming = false,
  error = '',
  onConfirm,
  onCancel,
}: ScopeActivationApprovalProps) {
  const summary = [
    preview.diff.in_scope_added.length > 0 && `+${preview.diff.in_scope_added.length} in scope`,
    preview.diff.in_scope_removed.length > 0 && `−${preview.diff.in_scope_removed.length} in scope`,
    preview.diff.out_of_scope_added.length > 0 &&
      `+${preview.diff.out_of_scope_added.length} out of scope`,
    preview.diff.out_of_scope_removed.length > 0 &&
      `−${preview.diff.out_of_scope_removed.length} out of scope`,
  ].filter(Boolean) as string[];

  return (
    <Card as="section" className="mt-4">
      <h3 className="break-words text-lg font-semibold">
        Confirm scope change — {preview.label?.trim() || profileLabel(preview.profile)}
      </h3>
      <p className="mt-2 break-words text-sm text-muted">
        Activating this profile changes the live Oracle scope and needs owner confirmation.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5 sm:gap-2">
        {preview.diff.scope_text_changed && <Badge>Scope description changed</Badge>}
        {summary.map((item) => (
          <Badge key={item}>{item}</Badge>
        ))}
        {!preview.diff.changed && <Badge>No scope changes</Badge>}
      </div>
      <div className="mt-4">
        <ScopeDiffView current={preview.current_scope} proposed={preview.proposed_scope} />
      </div>
      {error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap md:gap-3">
        <Button variant="outline" onClick={onCancel} disabled={confirming}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onConfirm} disabled={confirming}>
          {confirming ? 'Activating…' : 'Confirm activation'}
        </Button>
      </div>
    </Card>
  );
}
