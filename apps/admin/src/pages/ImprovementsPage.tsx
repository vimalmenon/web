import { AdminPageShell, Card } from '../components/ui';

export default function ImprovementsPage() {
  return (
    <AdminPageShell
      title="Improvements"
      description="Story improvements tracking and agent suggestions."
      relatedLinks={[{ text: 'Team Overview', to: '/team' }]}
    >
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">
          Improvements tracking interface coming soon.
        </p>
      </Card>
    </AdminPageShell>
  );
}
