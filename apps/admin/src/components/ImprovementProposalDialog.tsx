import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui';
import ImprovementProposalForm from './ImprovementProposalForm';
import type { Improvement } from '../lib/improvements';

export interface ImprovementProposalDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmitted: (improvement: Improvement) => void;
  proposer?: string;
}

export default function ImprovementProposalDialog({
  open,
  onClose,
  onSubmitted,
  proposer,
}: ImprovementProposalDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-label="Propose Improvement"
        className="sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>Propose Improvement</DialogTitle>
          <DialogDescription className="break-words">
            Submit a new improvement proposal for review.
          </DialogDescription>
        </DialogHeader>
        <ImprovementProposalForm proposer={proposer} onCancel={onClose} onSubmitted={onSubmitted} />
      </DialogContent>
    </Dialog>
  );
}
