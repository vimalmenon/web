import { ChevronDown, ChevronRight } from 'lucide-react';
import type { TreeNode } from '../lib/agents';
import AgentSkillsPanel from './AgentSkillsPanel';
import { Avatar, Badge, Button, Card } from './ui';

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
        <div className="flex items-start gap-2 sm:gap-3 md:gap-4">
          <Button
            iconOnly
            variant="outline"
            ariaLabel={`${isExpanded ? 'Hide' : 'Show'} details for ${agent.name}`}
            aria-expanded={isExpanded}
            fullWidth={false}
            onClick={() => onToggle(agent.id)}
            className="w-11 sm:w-12"
          >
            {isExpanded ? (
              <ChevronDown aria-hidden className="h-4 w-4" />
            ) : (
              <ChevronRight aria-hidden className="h-4 w-4" />
            )}
          </Button>
          <Avatar
            src={agent.avatar}
            alt={`${agent.name} avatar`}
            initials={agent.initials}
            size="md"
            decorative
          />
          <div className="min-w-0 flex-1 sm:min-w-0">
            <div className="min-w-0">
              <span className="break-words font-semibold">{agent.name}</span>
              <p className="mt-1 break-words text-sm text-muted">{agent.role}</p>
            </div>
            <div className="mt-2 flex min-w-0 flex-wrap gap-1.5 sm:gap-2">
              {agent.services.map((service) => (
                <Badge key={service.name}>{service.greekName ?? service.name}</Badge>
              ))}
            </div>
          </div>
        </div>

        {isExpanded && (
          <div className="mt-3 min-w-0 border-t border-border pt-3">
            <section>
              <h3 className="text-sm font-semibold">Role</h3>
              <p className="break-words text-sm text-muted">{agent.role}</p>
            </section>

            <section className="mt-3 min-w-0">
              <h3 className="text-sm font-semibold">Responsibilities</h3>
              <ul className="mt-2 min-w-0 list-disc space-y-1 pl-4 text-sm text-muted">
                {agent.responsibilities.map((responsibility) => (
                  <li key={responsibility} className="break-words">
                    {responsibility}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-3 min-w-0">
              <h3 className="text-sm font-semibold">Capabilities</h3>
              <ul className="mt-2 min-w-0 list-disc space-y-1 pl-4 text-sm text-muted">
                {agent.capabilities.map((capability) => (
                  <li key={capability} className="break-words">
                    {capability}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-3 min-w-0">
              <h3 className="text-sm font-semibold">Mapped services</h3>
              <ul className="mt-2 min-w-0 space-y-2 text-sm text-muted">
                {agent.services.map((service) => (
                  <li key={service.name} className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                      <Badge>{service.greekName ?? service.name}</Badge>
                      <span className="break-words font-medium text-foreground">
                        {service.name}
                      </span>
                    </div>
                    <p className="break-words">{service.function}</p>
                    {(service.greekName || service.mythRole) && (
                      <p className="break-words">
                        {[service.greekName, service.mythRole].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
            <AgentSkillsPanel agentId={agent.id} compact className="mt-3" />
          </div>
        )}
      </Card>

      {node.children.length > 0 && (
        <ul className="ml-2 mt-2 space-y-2 border-l border-border pl-2 sm:ml-4 sm:mt-3 sm:space-y-3 sm:pl-4">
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
