import { useMemo, useState } from 'react';
import AgentTreeNode from '../components/AgentTreeNode';
import { EmptyNote, PageHeader } from '../components/ui';
import { AGENTS, buildTree } from '../lib/agents';

export default function AgentsPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const tree = useMemo(() => buildTree(AGENTS), []);
  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  return (
    <>
      <PageHeader
        title="AI Team"
        description="The autonomous agents that design, build, document, and market the platform."
      />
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
