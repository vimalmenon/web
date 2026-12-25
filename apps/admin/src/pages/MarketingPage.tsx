import { Card } from '../components/ui';

export default function MarketingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Marketing</h1>
        <p className="text-muted-foreground mt-2">
          Marketing campaigns, lead generation, and outreach management.
        </p>
      </div>
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">Marketing dashboard coming soon.</p>
      </Card>
    </div>
  );
}
