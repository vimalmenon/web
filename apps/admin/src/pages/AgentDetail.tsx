import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  AdminPageShell,
  Avatar,
  Badge,
  Card,
  EmptyNote,
  ErrorNote,
  Skeleton,
} from '../components/ui';
import { useBreadcrumbTrail } from '../context/BreadcrumbContext';
import AgentDetailSelfImprovement from '../components/AgentDetailSelfImprovement';
import AgentSkillsPanel from '../components/AgentSkillsPanel';
import { listAgents, type Agent } from '../lib/agents';
import { agentToolsForAgent, agentToolLabel } from '../nav/hubs';

export default function AgentDetail() {
  const { id } = useParams();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    listAgents()
      .then((records) => {
        if (cancelled) return;
        // The API may return AgentRecord (reports_to) or the richer Agent shape (reportsTo).
        // Normalize to the Agent shape the rest of the page expects.
        const normalized = records.map((r) => {
          const rec = r as unknown as Record<string, unknown>;
          return {
            ...(rec as object),
            reportsTo: (rec.reportsTo ?? rec.reports_to ?? null) as string | null,
            responsibilities: (rec.responsibilities as string[] | undefined) ?? [],
            capabilities: (rec.capabilities as string[] | undefined) ?? [],
            services: (rec.services as Agent['services'] | undefined) ?? [],
            initials:
              (rec.initials as string | undefined) ??
              (rec.name as string | undefined)?.slice(0, 2).toUpperCase() ??
              '',
            avatar: rec.avatar as string | undefined,
          } as Agent;
        });
        setAgents(normalized);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message || 'Failed to load agents.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const agent = agents.find((a) => a.id === id);
  const tools = agent ? agentToolsForAgent(agent.id) : [];
  const reportsTo = agent?.reportsTo;
  const managerName = agents.find((a) => a.id === reportsTo)?.name ?? reportsTo;
  const breadcrumbItems = [
    { label: 'AI Team', to: '/agents' },
    { label: agent?.name || id || 'Agent' },
  ];
  useBreadcrumbTrail(breadcrumbItems);

  return (
    <div className="min-w-0">
      <Link
        to="/agents?tab=org-chart"
        className="mb-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-primary hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
      >
        <ArrowLeft aria-hidden className="h-4 w-4 shrink-0" />
        <span className="break-words">Org chart</span>
      </Link>

      {loading ? (
        <Skeleton rows={6} label="Loading agent details" />
      ) : error ? (
        <ErrorNote onRetry={() => window.location.reload()}>{error}</ErrorNote>
      ) : !agent ? (
        <EmptyNote>
          <span className="break-words">Agent not found.</span>
        </EmptyNote>
      ) : (
        <AdminPageShell
          title={agent.name}
          avatar={
            <Avatar
              key={agent.id}
              src={agent.avatar}
              initials={agent.initials}
              alt={`${agent.name} avatar`}
            />
          }
          relatedLinks={[]}
        >
          <p className="break-words text-sm text-muted">{agent.role}</p>
          <p className="mb-4 mt-1 break-words text-sm text-muted">
            {managerName == null ? 'Reports to no one' : `Reports to: ${managerName}`}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { title: 'Responsibilities', items: agent.responsibilities },
              { title: 'Capabilities', items: agent.capabilities },
            ].map(({ title, items }) => (
              <Card key={title} className="min-w-0">
                <h2 className="break-words font-semibold">{title}</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                  {items.map((item) => (
                    <li key={item} className="break-words">
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>
            ))}

            <Card className="min-w-0 sm:col-span-2">
              <h2 className="break-words font-semibold">Mapped services</h2>
              <ul className="mt-2 space-y-3">
                {agent.services.map((service) => (
                  <li key={service.name}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 break-words text-sm font-medium">
                        {service.name}
                      </span>
                      {service.greekName && (
                        <Badge wrap className="break-words">
                          {service.greekName}
                        </Badge>
                      )}
                    </div>
                    <p className="break-words text-sm text-muted">{service.function}</p>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="min-w-0 sm:col-span-2">
              <h2 className="break-words font-semibold">Tools</h2>
              {tools.length === 0 ? (
                <EmptyNote>No tools registered for this agent.</EmptyNote>
              ) : (
                <div className="overflow-x-auto">
                  <ul className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {tools.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <li key={tool.id} className="min-w-0 shrink-0">
                          <Link
                            to={tool.to}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-primary hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
                          >
                            <Icon aria-hidden className="h-4 w-4 shrink-0" />
                            <span className="break-words">{agentToolLabel(tool)}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </Card>

            <AgentSkillsPanel agentId={agent.id} />
            <AgentDetailSelfImprovement agentId={agent.id} />
          </div>
        </AdminPageShell>
      )}
    </div>
  );
}
