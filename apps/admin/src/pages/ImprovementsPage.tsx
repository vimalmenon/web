import { Card } from '../components/ui';

export default function ImprovementsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Story Improvements</h1>
        <p className="text-muted-foreground mt-2">
          Track continuous improvements and process enhancements across stories.
        </p>
      </div>
      <Card className="p-6">
        <p className="text-sm text-muted-foreground">
          Improvements tracking dashboard coming soon.
        </p>
      </Card>
    </div>
  );
}
