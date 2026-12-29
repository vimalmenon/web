import { OrgChart as ReactOrgChart } from '@dabeng/react-orgchart';
import '../styles/orgchart.css';
import { Link } from 'react-router-dom';
import { Avatar, Badge, Card, EmptyNote } from './ui';
import type { Agent } from '../lib/agents';

interface OrgChartNodeData {
  id: string;
  title: string;
  name: string;
  role: string;
  parent_id?: string | null;
  children?: OrgChartNodeData[];
}

function buildHierarchy(agents: Agent[]): OrgChartNodeData[] {
  const nodeMap = new Map<string, OrgChartNodeData>();
  const roots: OrgChartNodeData[] = [];

  // Create nodes
  for (const agent of agents) {
    nodeMap.set(agent.id, {
      id: agent.id,
      title: agent.name,
      name: agent.name,
      role: agent.role,
      parent_id: agent.reports_to || null,
    });
  }

  // Build tree
  for (const agent of agents) {
    const node = nodeMap.get(agent.id)!;
    if (agent.reports_to && nodeMap.has(agent.reports_to)) {
      const parent = nodeMap.get(agent.reports_to)!;
      if (!parent.children) {
        parent.children = [];
      }
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function CustomNode(props: Record<string, unknown> & { nodeData?: OrgChartNodeData }) {
  const nodeData = props.nodeData ?? (props as unknown as OrgChartNodeData);
  return (
    <Card className="w-full min-w-0 max-w-full sm:min-w-64 sm:max-w-xs">
      <Link
        to={`/agents/${nodeData.id}`}
        className="flex flex-col gap-2 p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex items-center gap-2">
          <Avatar
            initials={nodeData.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
            alt={`${nodeData.name} avatar`}
            size="sm"
            decorative
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">{nodeData.name}</h3>
            <p className="truncate text-xs text-muted">{nodeData.role}</p>
          </div>
        </div>
        <Badge tone="primary" className="self-start text-xs">
          View details
        </Badge>
      </Link>
    </Card>
  );
}

export default function OrgChart({ agents }: { agents: Agent[] }) {
  const hierarchy = buildHierarchy(agents);

  if (hierarchy.length === 0) {
    return (
      <div className="py-8 text-center">
        <EmptyNote>No agents registered yet.</EmptyNote>
      </div>
    );
  }

  // Wrap in a single root if multiple roots exist
  const datasource =
    hierarchy.length === 1
      ? hierarchy[0]
      : {
          id: 'root',
          title: 'Organization',
          name: 'Organization',
          role: '',
          children: hierarchy,
        };

  return (
    <div className="overflow-auto rounded-lg border border-border bg-surface p-4">
      <ReactOrgChart
        datasource={datasource}
        NodeTemplate={CustomNode}
        pan={true}
        zoom={true}
        draggable={false}
      />
    </div>
  );
}
