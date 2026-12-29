import { Link } from 'react-router-dom';
import { Avatar, Badge, Card, EmptyNote } from './ui';
import type { Agent } from '../lib/agents';
import './OrgChart.css';

interface OrgChartNodeData {
  id: string;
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

function OrgNode({ node }: { node: OrgChartNodeData }) {
  return (
    <li className="org-node">
      <Link to={`/agents/${node.id}`} className="org-node-link">
        <Card className="org-node-card">
          <div className="flex items-center gap-2">
            <Avatar
              initials={node.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
              alt={`${node.name} avatar`}
              size="sm"
              decorative
            />
            <div className="min-w-0 flex-1">
              <h3 className="min-w-0 truncate font-semibold">{node.name}</h3>
              <p className="min-w-0 truncate text-xs text-muted">{node.role}</p>
            </div>
          </div>
          <Badge tone="primary" className="mt-2 self-start text-xs">
            View details
          </Badge>
        </Card>
      </Link>
      {node.children && node.children.length > 0 && (
        <ul className="org-children">
          {node.children.map((child) => (
            <OrgNode key={child.id} node={child} />
          ))}
        </ul>
      )}
    </li>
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

  return (
    <div className="org-chart-container">
      <ul className="org-tree">
        {hierarchy.map((root) => (
          <OrgNode key={root.id} node={root} />
        ))}
      </ul>
    </div>
  );
}
