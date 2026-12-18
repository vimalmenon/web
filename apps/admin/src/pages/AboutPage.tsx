import { Badge, Card, PageHeader } from '../components/ui';

/** Introduces the admin console, its AI team, and its observability tools. */
export default function AboutPage() {
  return (
    <>
      <PageHeader title="About" description="About the Complete Automate admin console." />
      <div className="grid w-full max-w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="min-w-0 space-y-2 break-words">
          <Badge tone="primary">Operations</Badge>
          <h2 className="break-words font-semibold">Admin console</h2>
          <p className="text-sm text-muted">
            Manage customer leads and messages, and access the services that support Complete
            Automate.
          </p>
        </Card>
        <Card className="min-w-0 space-y-2 break-words">
          <Badge tone="info">Automation</Badge>
          <h2 className="break-words font-semibold">AI team and agents</h2>
          <p className="text-sm text-muted">
            Meet the AI agents and see how their roles support product planning, engineering, and
            quality assurance.
          </p>
        </Card>
        <Card className="min-w-0 space-y-2 break-words">
          <Badge tone="neutral">Monitoring</Badge>
          <h2 className="break-words font-semibold">Observability</h2>
          <p className="text-sm text-muted">
            Check service health, explore logs and metrics, and review alerts when something needs
            attention.
          </p>
        </Card>
      </div>
    </>
  );
}
