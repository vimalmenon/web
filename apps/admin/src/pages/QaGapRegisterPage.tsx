import { AdminPageShell } from '../components/ui';
import QaGapRegister from '../components/QaGapRegister';

export default function QaGapRegisterPage() {
  return (
    <AdminPageShell
      title="QA Gap Register"
      description="Review QA scanner findings for missing criteria, undocumented flows, untested edge cases and business-logic mismatches. Product owner triages each gap; nothing is auto-filed as a story."
      relatedLinks={[
        { to: '/team/quality-analyst', label: 'Quality Analyst' },
        { to: '/stories/qa-review', label: 'QA Review Queue' },
      ]}
    >
      <QaGapRegister />
    </AdminPageShell>
  );
}
