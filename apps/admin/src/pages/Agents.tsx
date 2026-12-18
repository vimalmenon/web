import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import AgentTreeNode from '../components/AgentTreeNode';
import { Badge, Card, EmptyNote, PageHeader, Tabs } from '../components/ui';
import { AGENTS, buildTree } from '../lib/agents';
import type { Agent } from '../lib/agents';
import { getAgentRegistry } from '../lib/api';
import { AGENT_ROUTES, AGENT_TOOLS } from '../nav/hubs';
import BlogWriterPage from './BlogWriterPage';
import ScriptWriterPage from './ScriptWriterPage';

type TabValue = 'directory' | 'org-chart' | 'blog-writer' | 'youtube-script';

function parseTab(value: string | null): TabValue {
  return value === 'directory' ||
    value === 'org-chart' ||
    value === 'blog-writer' ||
    value === 'youtube-script'
    ? value
    : 'directory';
}

export default function Agents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabValue>(() => parseTab(searchParams.get('tab')));
  const [registry, setRegistry] = useState<readonly Agent[]>(AGENTS);

  useEffect(() => {
    let active = true;
    getAgentRegistry()
      .then((items) => {
        if (active) setRegistry(items);
      })
      .catch(() => {
        // Registry endpoint unavailable: keep the bundled static agent list.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setTab(parseTab(searchParams.get('tab')));
  }, [searchParams]);

  const agents = registry
    .map((agent) => ({ ...agent, to: AGENT_ROUTES[agent.id] }))
    .filter((agent) => agent.to);
  const tree = useMemo(() => buildTree(registry), [registry]);
  const serviceCount = useMemo(
    () => new Set(registry.flatMap((agent) => agent.services.map((service) => service.name))).size,
    [registry]
  );
  const changeTab = (nextTab: TabValue) => {
    setTab(nextTab);
    setSearchParams(nextTab === 'directory' ? {} : { tab: nextTab }, { replace: true });
  };
  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  return (
    <>
      <PageHeader
        title="AI Team"
        description="The autonomous agents that design, build, document, and market the platform."
      />
      <Tabs<TabValue>
        aria-label="AI Team views"
        value={tab}
        onValueChange={changeTab}
        scrollable
        options={[
          { value: 'directory', label: 'Directory' },
          { value: 'org-chart', label: 'Org chart' },
          { value: 'blog-writer', label: 'Blog Writer' },
          { value: 'youtube-script', label: 'YouTube Script' },
        ]}
      />
      <div className="mt-4">
        {tab === 'blog-writer' ? (
          <BlogWriterPage />
        ) : tab === 'youtube-script' ? (
          <ScriptWriterPage />
        ) : tab === 'directory' ? (
          <>
            <div className="flex items-center gap-2">
              <Users aria-hidden className="h-5 w-5 text-primary" />
              <Badge tone="primary">{agents.length} agents</Badge>
            </div>
            {agents.length === 0 ? (
              <EmptyNote>No agents registered yet.</EmptyNote>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {agents.map((agent) => (
                  <Link
                    key={agent.id}
                    to={agent.to}
                    aria-label={`Open ${agent.name}`}
                    className="group block rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Card className="flex h-full flex-col gap-2 transition-colors group-hover:bg-surface-muted/20">
                      <div className="flex items-center gap-2">
                        <span aria-hidden="true" className="shrink-0">
                          <Badge
                            tone="primary"
                            size="md"
                            className="h-11 w-11 justify-center font-semibold"
                          >
                            {agent.initials}
                          </Badge>
                        </span>
                        <h3 className="break-words font-semibold">{agent.name}</h3>
                      </div>
                      <p className="break-words text-sm text-muted">{agent.role}</p>
                      <span className="mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary">
                        Open tool
                      </span>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
            <h2 className="mt-6 text-lg font-semibold">Tools</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {AGENT_TOOLS.map(({ id, text, to, icon: Icon }) => (
                <Link
                  key={id}
                  to={to}
                  aria-label={`Open ${text}`}
                  className="group block rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Card className="flex h-full flex-col gap-2 transition-colors group-hover:bg-surface-muted/20">
                    <div className="flex items-center gap-2">
                      <Icon aria-hidden className="h-5 w-5 text-primary" />
                      <h3 className="break-words font-semibold">{text}</h3>
                    </div>
                    <span className="mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary">
                      Open tool
                    </span>
                  </Card>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <>
            <Card className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
              <Badge tone="primary">{registry.length} agents</Badge>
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
        )}
      </div>
    </>
  );
}
