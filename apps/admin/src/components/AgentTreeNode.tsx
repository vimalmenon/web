import { ChevronDown, ChevronRight } from 'lucide-react';
import type { TreeNode } from '../lib/agents';
import { Badge, Card } from './ui';

export default function AgentTreeNode({
  node,
  expandedId,
  onToggle,
}: {
  node: TreeNode;
  expandedId: string | null;
  onToggle: (id: string) => void;
}) {
  const { agent } = node;
  const isExpanded = expandedId === agent.id;

  return (
    <li>
      <Card className="w-full max-w-full">
        <div className="flex items-start gap-3">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${agent.name}`}
            onClick={() => onToggle(agent.id)}
            className="grid min-h-11 w-11 shrink-0 place-items-center rounded-lg border border-border hover:bg-surface-muted sm:min-h-0"
          >
            {isExpanded ? (
              <ChevronDown aria-hidden className="h-4 w-4" />
            ) : (
              <ChevronRight aria-hidden className="h-4 w-4" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="break-words font-semibold">{agent.name}</span>
              <Badge tone="primary">{agent.role}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {agent.services.map((service) => (
                <Badge key={service.name}>{service.greekName ?? service.name}</Badge>
              ))}
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-3 border-t border-border pt-3">
            <p className="text-sm">{agent.role}</p>

            <section className="mt-3">
              <h3 className="text-sm font-semibold">Responsibilities</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted">
                {agent.responsibilities.map((responsibility) => (
                  <li key={responsibility}>{responsibility}</li>
                ))}
              </ul>
            </section>

            <section className="mt-3">
              <h3 className="text-sm font-semibold">Capabilities</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted">
                {agent.capabilities.map((capability) => (
                  <li key={capability}>{capability}</li>
                ))}
              </ul>
            </section>

            <section className="mt-3">
              <h3 className="text-sm font-semibold">Mapped services</h3>
              <ul className="mt-2 space-y-2 text-sm text-muted">
                {agent.services.map((service) => (
                  <li key={service.name}>
                    <p>
                      <span className="font-medium text-foreground">{service.name}</span>
                      <span> — {service.function}</span>
                    </p>
                    {(service.greekName || service.mythRole) && (
                      <p>{[service.greekName, service.mythRole].filter(Boolean).join(' · ')}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </Card>

      {node.children.length > 0 && (
        <ul className="ml-4 mt-3 space-y-3 border-l border-border pl-4">
          {node.children.map((child) => (
            <AgentTreeNode
              key={child.agent.id}
              node={child}
              expandedId={expandedId}
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
