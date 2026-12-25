import { AdminPageShell, Card } from '../components/ui';

export default function MarketingPage() {
  return (
    <AdminPageShell
      title="Marketing"
      description="Marketing campaigns and outreach tracking."
      relatedLinks={[{ text: 'Team Overview', to: '/team' }]}
    >
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">
          Marketing management interface coming soon.
        </p>
      </Card>
    </AdminPageShell>
  );
}
