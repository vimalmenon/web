import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import AgentTreeNode from '../components/AgentTreeNode';
import AgentImprovementTrendsPanel from '../components/AgentImprovementTrendsPanel';
import AgentManagementPanel from '../components/AgentManagementPanel';
import AgentSelfImprovementPanel from '../components/AgentSelfImprovementPanel';
import AgentSkillsPanel from '../components/AgentSkillsPanel';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Skeleton,
  Tabs,
} from '../components/ui';
import { AGENTS, buildTree, type Agent } from '../lib/agents';
import { unwrapListResponse } from '../lib/api';
import { useActiveProfile } from '../lib/activeProfile';
import { AGENT_ROUTES, AGENT_TOOLS, agentToolsForAgent, agentToolLabel } from '../nav/hubs';
import BlogWriterPage from './BlogWriterPage';
import ScriptWriterPage from './ScriptWriterPage';

type TabValue =
  | 'directory'
  | 'org-chart'
  | 'manage'
  | 'self-improvement'
  | 'trends'
  | 'blog-writer'
  | 'youtube-script';

function parseTab(value: string | null): TabValue {
  return value === 'directory' ||
    value === 'org-chart' ||
    value === 'manage' ||
    value === 'self-improvement' ||
    value === 'trends' ||
    value === 'blog-writer' ||
    value === 'youtube-script'
    ? value
    : 'directory';
}

export default function Agents({
  loadState = 'ready',
  registryAgents = AGENTS,
  registryResponse,
}: {
  loadState?: 'loading' | 'error' | 'ready';
  registryAgents?: readonly Agent[];
  registryResponse?: unknown;
} = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [skillsAgentId, setSkillsAgentId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabValue>(() => parseTab(searchParams.get('tab')));
  const { activeProfile } = useActiveProfile();

  useEffect(() => {
    setTab(parseTab(searchParams.get('tab')));
  }, [searchParams]);

  const resolvedAgents =
    registryResponse !== undefined ? unwrapListResponse<Agent>(registryResponse) : registryAgents;
  const profileByAgent = useMemo(
    () => new Map(resolvedAgents.map((agent) => [agent.id, agent.profileEnabled])),
    [resolvedAgents]
  );
  const isAgentEnabledForProfile = (agentId: string) => {
    const enabled = profileByAgent.get(agentId);
    return !enabled || enabled.length === 0 || enabled.includes(activeProfile);
  };
  const agents = resolvedAgents
    .map((agent) => ({ ...agent, to: AGENT_ROUTES[agent.id] }))
    .filter((agent) => agent.to)
    .filter((agent) => isAgentEnabledForProfile(agent.id));
  const tree = useMemo(() => buildTree(agents), [agents]);
  const serviceCount = useMemo(
    () => new Set(agents.flatMap((agent) => agent.services.map((service) => service.name))).size,
    [agents]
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
          { value: 'manage', label: 'Manage' },
          { value: 'self-improvement', label: 'Self-improvement' },
          { value: 'trends', label: 'Over time' },
          ...(isAgentEnabledForProfile('blog-writer')
            ? [{ value: 'blog-writer' as const, label: 'Blog Writer' }]
            : []),
          ...(isAgentEnabledForProfile('youtube-script')
            ? [{ value: 'youtube-script' as const, label: 'YouTube Script' }]
            : []),
        ]}
      />
      <div className="mt-4">
        {loadState === 'loading' ? (
          <Skeleton rows={4} label="Loading agents" />
        ) : loadState === 'error' ? (
          <ErrorNote>Unable to load the agent registry.</ErrorNote>
        ) : tab === 'self-improvement' ? (
          <AgentSelfImprovementPanel />
        ) : tab === 'trends' ? (
          <AgentImprovementTrendsPanel />
        ) : tab === 'manage' ? (
          <AgentManagementPanel />
        ) : tab === 'blog-writer' ? (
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
              <EmptyNote>No agents available yet.</EmptyNote>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {agents.map((agent) => (
                  <Card key={agent.id} className="flex h-full min-w-0 flex-col gap-2">
                    <Link
                      to={`/agents/${agent.id}`}
                      className="group flex min-w-0 flex-1 flex-col gap-2 rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Avatar
                          src={agent.avatar}
                          alt={`${agent.name} avatar`}
                          initials={agent.initials}
                          size="md"
                          decorative
                        />
                        <h3 className="min-w-0 flex-1 break-words wrap-anywhere font-semibold">
                          {agent.name}
                        </h3>
                      </div>
                      <p className="break-words text-sm text-muted">{agent.role}</p>
                      <span className="mt-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary">
                        Open details
                      </span>
                    </Link>
                    {agentToolsForAgent(agent.id).map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <Link
                          key={tool.id}
                          to={tool.to}
                          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-primary hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
                        >
                          <Icon aria-hidden className="h-4 w-4 shrink-0" />
                          <span className="break-words">{agentToolLabel(tool)}</span>
                        </Link>
                      );
                    })}
                    <Button
                      aria-label={`View skills for ${agent.name}`}
                      aria-expanded={skillsAgentId === agent.id}
                      aria-controls={`agent-skills-${agent.id}`}
                      onClick={() =>
                        setSkillsAgentId((current) => (current === agent.id ? null : agent.id))
                      }
                      className="justify-center"
                    >
                      View skills
                    </Button>
                  </Card>
                ))}
              </div>
            )}
            {skillsAgentId && (
              <div id={`agent-skills-${skillsAgentId}`} className="mt-4 min-w-0">
                <AgentSkillsPanel agentId={skillsAgentId} />
              </div>
            )}
            <h2 className="mt-6 text-lg font-semibold">Tools</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {AGENT_TOOLS.map(({ id, text, to, icon: Icon }) => (
                <Link
                  key={id}
                  to={to}
                  className="group block min-w-0 rounded-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Card className="flex h-full flex-col gap-2 transition-colors group-hover:bg-surface-muted/20">
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                      <h3 className="min-w-0 flex-1 break-words wrap-anywhere font-semibold">
                        {text}
                      </h3>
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
              <Badge tone="primary">{agents.length} agents</Badge>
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
