import { AdminPageShell, Card } from '../components/ui';

export default function PageEnhancementPage() {
  return (
    <AdminPageShell
      title="Page Enhancement"
      description="UI/UX enhancement tracking and prioritization."
      relatedLinks={[{ text: 'Team Overview', to: '/team' }]}
    >
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">
          Page enhancement management interface coming soon.
        </p>
      </Card>
    </AdminPageShell>
  );
}
