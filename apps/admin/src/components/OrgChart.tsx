import { Link } from 'react-router-dom';
import { Avatar, Badge, Card, EmptyNote } from './ui';
import type { Agent } from '../lib/agents';
import { lazy, Suspense, useMemo } from 'react';
import '@dabeng/react-orgchart/style.css';

// Lazy load the OrgChart library to prevent it from blocking app initialization
const OrgChart = lazy(() => import('@dabeng/react-orgchart'));

interface OrgChartNode {
  id: string;
  name: string;
  role: string;
  parent_id?: string | null;
  children?: OrgChartNode[];
}

function buildHierarchy(agents: Agent[]): OrgChartNode {
  const nodeMap = new Map<string, OrgChartNode>();
  const roots: OrgChartNode[] = [];

  // Create nodes
  for (const agent of agents) {
    nodeMap.set(agent.id, {
      id: agent.id,
      name: agent.name,
      role: agent.role,
      parent_id: agent.reportsTo || null,
    });
  }

  // Build tree
  for (const agent of agents) {
    const node = nodeMap.get(agent.id)!;
    if (agent.reportsTo && nodeMap.has(agent.reportsTo)) {
      const parent = nodeMap.get(agent.reportsTo)!;
      if (!parent.children) {
        parent.children = [];
      }
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  // Return single root with all roots as children
  if (roots.length === 1) {
    return roots[0];
  }
  return {
    id: '__root__',
    name: 'Organization',
    role: '',
    children: roots,
  };
}

function getMaxDepth(nodes: OrgChartNode[]): number {
  let maxDepth = 0;
  for (const node of nodes) {
    if (node.children && node.children.length > 0) {
      maxDepth = Math.max(maxDepth, getMaxDepth(node.children));
    }
  }
  return maxDepth + 1;
}

function NodeTemplate({ nodeData }: { nodeData: OrgChartNode }) {
  return (
    <Link to={`/agents/${nodeData.id}`} className="block no-underline">
      <Card className="p-3">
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
            <h3 className="min-w-0 truncate font-semibold">{nodeData.name}</h3>
            <p className="min-w-0 truncate text-xs text-muted">{nodeData.role}</p>
          </div>
        </div>
        <Badge tone="primary" className="mt-2 self-start text-xs">
          View details
        </Badge>
      </Card>
    </Link>
  );
}

export default function OrgChartWrapper({ agents }: { agents: Agent[] }) {
  const hierarchy = useMemo(() => buildHierarchy(agents), [agents]);

  if (!hierarchy.children || hierarchy.children.length === 0) {
    return (
      <div className="py-8 text-center">
        <EmptyNote>No agents registered yet.</EmptyNote>
      </div>
    );
  }

  const maxDepth = getMaxDepth([hierarchy]);

  return (
    <div className="org-chart-container overflow-auto p-4">
      <Suspense fallback={<div>Loading org chart...</div>}>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <OrgChart
          data={hierarchy as any}
          visibleLevel={maxDepth}
          nodeTemplate={(data: unknown) => <NodeTemplate nodeData={data as OrgChartNode} />}
        />
      </Suspense>
    </div>
  );
}
