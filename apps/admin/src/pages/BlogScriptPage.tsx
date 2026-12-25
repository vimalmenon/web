import { AdminPageShell, Card } from '../components/ui';

export default function BlogScriptPage() {
  return (
    <AdminPageShell
      title="Blog Script"
      description="Manage blog content scripts and editorial workflows."
      relatedLinks={[{ text: 'Team Overview', to: '/team' }]}
    >
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">
          Blog script management interface coming soon.
        </p>
      </Card>
    </AdminPageShell>
  );
}
