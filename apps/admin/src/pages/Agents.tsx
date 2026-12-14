import { Link, useNavigate } from 'react-router-dom';
import { Users } from 'lucide-react';
import { Badge, Button, Card, PageHeader } from '../components/ui';
import { AGENTS } from '../lib/agents';
import { AGENT_ROUTES } from '../nav';

export default function Agents() {
  const navigate = useNavigate();
  const agents = AGENTS.map((agent) => ({ ...agent, to: AGENT_ROUTES[agent.id] })).filter(
    (agent) => agent.to
  );

  return (
    <>
      <PageHeader
        title="AI Team"
        description="The autonomous agents that design, build, document, and market the platform."
        actions={<Button onClick={() => navigate('/agents/org-chart')}>Org chart</Button>}
      />
      <div className="mb-4 flex items-center gap-2">
        <Users aria-hidden className="h-5 w-5 text-primary" />
        <Badge tone="primary">{agents.length} agents</Badge>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent) => (
          <Card key={agent.id} className="flex flex-col gap-2">
            <h3 className="break-words font-semibold">{agent.name}</h3>
            <p className="break-words text-sm text-muted">{agent.role}</p>
            <Link
              to={agent.to}
              className="mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
            >
              Open tool
            </Link>
          </Card>
        ))}
      </div>
    </>
  );
}
