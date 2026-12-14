import { useMemo, useState } from 'react';
import AgentTreeNode from '../components/AgentTreeNode';
import { Badge, Card, EmptyNote, PageHeader } from '../components/ui';
import { AGENTS, buildTree } from '../lib/agents';

export default function AgentsPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const tree = useMemo(() => buildTree(AGENTS), []);
  const serviceCount = new Set(
    AGENTS.flatMap((agent) => agent.services.map((service) => service.name))
  ).size;
  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  return (
    <>
      <PageHeader
        title="AI Team"
        description="The autonomous agents that design, build, document, and market the platform."
      />
      <Card className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
        <Badge tone="primary">{AGENTS.length} agents</Badge>
        <span aria-hidden>·</span>
        <Badge>{serviceCount} services</Badge>
      </Card>
      {tree.length === 0 ? (
        <EmptyNote>No agents registered yet.</EmptyNote>
      ) : (
        <ul className="space-y-3">
          {tree.map((node) => (
            <AgentTreeNode
              key={node.agent.id}
              node={node}
              expandedId={expandedId}
              onToggle={toggle}
            />
          ))}
        </ul>
      )}
    </>
  );
}
