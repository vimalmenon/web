import { Card, Badge } from '../components/ui';

// Test data structure for org chart
interface AgentNode {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  children?: AgentNode[];
}

// Sample agent hierarchy based on current system
const TEST_AGENTS: AgentNode[] = [
  {
    id: 'oracle',
    name: 'Oracle',
    role: 'Guideline-grounded business decision-maker',
    responsibilities: [
      'Apply business guidelines',
      'Explain decision recommendations',
    ],
    children: [
      {
        id: 'product-owner',
        name: 'Product Owner',
        role: 'Story-level ownership: scope, acceptance criteria, priority and sequencing',
        responsibilities: [
          'Own the backlog at story level',
          'Break work into stories with acceptance criteria',
          'Choose priority, sequencing and dependencies',
        ],
        children: [
          {
            id: 'code-analyst',
            name: 'Code Analyst',
            role: 'Code-level decisions: which files change, implementation approach, effort/risk sizing',
            responsibilities: [
              'Inspect the code and name the affected files',
              'Decide the implementation approach and sizing',
              'Review story drafts for technical feasibility',
            ],
          },
          {
            id: 'quality-analyst',
            name: 'Quality Analyst',
            role: 'Independent acceptance-criteria verification and QA sign-off',
            responsibilities: [
              'Verify every completed story against its structured acceptance criteria',
              'Require clickable evidence before sign-off',
              'Send failed reviews back to In Progress',
            ],
          },
          {
            id: 'seo',
            name: 'SEO Agent',
            role: 'Reviews sites weekly and on demand, proposing search-visibility improvements',
            responsibilities: [
              'Crawl home.completeautomate.com and vimalmenon.com',
              'Audit titles, meta descriptions, headings',
              'Propose prioritized search-visibility fixes',
            ],
          },
          {
            id: 'ux-designer',
            name: 'UX Designer',
            role: 'Experience-level design ownership across mobile, tablet, desktop',
            responsibilities: [
              'Review screens across mobile, tablet, desktop',
              'Propose visual and UX improvements',
              'Track whether proposed improvements landed',
            ],
          },
        ],
      },
      {
        id: 'knowledge-manager',
        name: 'Knowledge Manager',
        role: 'Update and retrieve knowledge from the wiki',
        responsibilities: [
          'Update wiki with new knowledge from completed work',
          'Retrieve and answer questions from trusted knowledge',
          'Route questions to specialist agents',
        ],
      },
      {
        id: 'blog-writer',
        name: 'Blog Writer',
        role: 'Blog content pipeline',
        responsibilities: [
          'Draft blog content',
          'Refine content for publication',
        ],
      },
      {
        id: 'youtube-script',
        name: 'YouTube Script',
        role: 'Video script content pipeline',
        responsibilities: [
          'Plan video narratives',
          'Write presenter-ready scripts',
        ],
      },
      {
        id: 'marketing',
        name: 'Marketing',
        role: 'Leads, contacts, and subscriber support',
        responsibilities: [
          'Manage lead-oriented content',
          'Support contact and subscriber workflows',
        ],
      },
      {
        id: 'content-strategist',
        name: 'Content Strategist',
        role: 'Reviews site content for message clarity, audience fit, page structure',
        responsibilities: [
          'Review home.completeautomate.com and vimalmenon.com',
          'Assess message clarity and audience fit',
          'Identify missing or duplicated topics',
        ],
      },
    ],
  },
];

function AgentCard({ agent }: { agent: AgentNode }) {
  return (
    <Card className="min-w-[280px] max-w-[320px]">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
            {agent.name.charAt(0)}
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">{agent.name}</h3>
            <p className="text-xs text-muted">{agent.id}</p>
          </div>
        </div>
        <p className="text-sm text-muted">{agent.role}</p>
        <div className="flex flex-wrap gap-1">
          <Badge tone="info">{agent.responsibilities.length} responsibilities</Badge>
        </div>
      </div>
    </Card>
  );
}

function OrgNode({ node, level = 0 }: { node: AgentNode; level?: number }) {
  return (
    <div className="flex flex-col items-center">
      <AgentCard agent={node} />
      {node.children && node.children.length > 0 && (
        <>
          <div className="h-8 w-px bg-border" />
          <div className="flex gap-4">
            {node.children.map((child) => (
              <div key={child.id} className="flex flex-col items-center">
                <div className="h-8 w-px bg-border" />
                <OrgNode node={child} level={level + 1} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function OrgChartTest() {
  const agents = TEST_AGENTS;

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Agent Organization Chart (Test)</h1>
        <p className="text-muted mt-2">
          Visual test of agent hierarchy using CSS-based org chart
        </p>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          {agents.map((agent) => (
            <OrgNode key={agent.id} node={agent} />
          ))}
        </div>
      </div>

      <div className="mt-8 p-4 bg-surface-muted rounded-lg">
        <h2 className="font-semibold mb-2">Test Notes:</h2>
        <ul className="list-disc list-inside space-y-1 text-sm text-muted">
          <li>This is a CSS-based prototype (no external library)</li>
          <li>Shows 11 agents in hierarchical structure</li>
          <li>Oracle is root with 6 direct reports</li>
          <li>Product Owner has 4 direct reports</li>
          <li>Each card shows name, role, and responsibility count</li>
          <li>Next step: Replace with @dabeng/react-orgchart for better UX</li>
        </ul>
      </div>
    </div>
  );
}
