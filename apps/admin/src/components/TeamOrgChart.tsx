import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import OrgChart from '@dabeng/react-orgchart';
import type { OrgChartNode } from '@dabeng/react-orgchart';
import '@dabeng/react-orgchart/dist/ChartContainer.css';
import type { TeamMember } from '../pages/TeamPage';
import { Button } from './ui';

interface TeamOrgChartProps {
  members: readonly TeamMember[];
}

// Transform flat TEAM_MEMBERS array into nested org chart structure
function buildOrgChartData(members: readonly TeamMember[]): OrgChartNode {
  const memberMap = new Map<string, OrgChartNode>();

  // First pass: create all nodes
  members.forEach((member) => {
    memberMap.set(member.id, {
      id: member.id,
      name: member.name,
      role: member.role,
      description: member.description,
      tone: member.tone,
      to: member.to,
      children: [],
    });
  });

  // Second pass: build hierarchy
  const roots: OrgChartNode[] = [];
  members.forEach((member) => {
    const node = memberMap.get(member.id)!;
    if (member.reportsTo) {
      const parent = memberMap.get(member.reportsTo);
      if (parent) {
        parent.children!.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  // Return root node (should be Product Owner)
  return roots[0] || { id: 'root', name: 'Root', children: [] };
}

// Custom node template
function NodeTemplate({ nodeData }: { nodeData: OrgChartNode }) {
  return (
    <div className="org-node">
      <div className="org-node-header">
        <span className="org-node-name">{nodeData.name}</span>
        <span className={`org-node-badge org-node-badge-${nodeData.tone || 'neutral'}`}>
          {nodeData.role}
        </span>
      </div>
      <p className="org-node-description">{nodeData.description}</p>
    </div>
  );
}

export default function TeamOrgChart({ members }: TeamOrgChartProps) {
  const navigate = useNavigate();
  const orgchartRef = useRef<{ expandAllNodes: () => void } | null>(null);

  const datasource = buildOrgChartData(members);

  const handleNodeClick = (event: React.MouseEvent, nodeData: OrgChartNode) => {
    event.preventDefault();
    event.stopPropagation();

    if (nodeData.to) {
      navigate(nodeData.to as string);
    }
  };

  return (
    <div className="team-org-chart-container">
      <div className="team-org-chart-controls">
        <Button
          onClick={() => orgchartRef.current?.expandAllNodes()}
          aria-label="Expand all nodes"
          variant="outline"
          size="sm"
        >
          Expand All
        </Button>
        <Button
          onClick={() => {
            // Collapse all by resetting datasource
            if (orgchartRef.current) {
              // Library doesn't have collapseAll, so we just expand
              orgchartRef.current.expandAllNodes();
            }
          }}
          aria-label="Reset view"
          variant="outline"
          size="sm"
        >
          Reset View
        </Button>
      </div>

      <div className="team-org-chart-wrapper">
        <OrgChart
          ref={orgchartRef}
          datasource={datasource}
          NodeTemplate={NodeTemplate}
          onClickNode={handleNodeClick}
          pan={true}
          zoom={true}
          zoominLimit={3}
          zoomoutLimit={0.5}
          collapsible={true}
          draggable={false}
          chartClass="team-org-chart"
          containerClass="team-org-chart-outer"
        />
      </div>

      <style>{`
        .team-org-chart-container {
          width: 100%;
          height: calc(100vh - 200px);
          min-height: 500px;
          display: flex;
          flex-direction: column;
        }
        
        .team-org-chart-controls {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
          flex-wrap: wrap;
        }
        
        .org-chart-btn {
          padding: 0.5rem 1rem;
          border: 1px solid var(--border);
          background: var(--surface);
          color: var(--foreground);
          border-radius: 0.375rem;
          cursor: pointer;
          font-size: 0.875rem;
          transition: all 0.2s;
        }
        
        .org-chart-btn:hover {
          background: var(--primary);
          color: white;
          border-color: var(--primary);
        }
        
        .team-org-chart-wrapper {
          flex: 1;
          overflow: auto;
          border: 1px solid var(--border);
          border-radius: 0.5rem;
          background: var(--surface);
        }
        
        .team-org-chart-outer {
          width: 100%;
          height: 100%;
        }
        
        .team-org-chart {
          min-width: 100%;
          min-height: 100%;
        }
        
        .org-node {
          padding: 1rem;
          background: var(--card);
          border: 2px solid var(--border);
          border-radius: 0.5rem;
          min-width: 200px;
          max-width: 250px;
          cursor: pointer;
          transition: all 0.2s;
        }
        
        .org-node:hover {
          border-color: var(--primary);
          box-shadow: 0 4px 12px var(--shadow-color, rgba(0, 0, 0, 0.1));
          transform: translateY(-2px);
        }
        
        .org-node-header {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }
        
        .org-node-name {
          font-weight: 600;
          font-size: 0.95rem;
          color: var(--foreground);
        }
        
        .org-node-badge {
          display: inline-block;
          padding: 0.25rem 0.5rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 500;
          width: fit-content;
        }
        
        .org-node-badge-primary {
          background: var(--primary-light, #e0f2fe);
          color: var(--primary-dark, #0369a1);
        }
        
        .org-node-badge-info {
          background: var(--info-light, #dbeafe);
          color: var(--info-dark, #1e40af);
        }
        
        .org-node-badge-success {
          background: var(--success-light, #dcfce7);
          color: var(--success-dark, #166534);
        }
        
        .org-node-badge-warning {
          background: var(--warning-light, #fef3c7);
          color: var(--warning-dark, #92400e);
        }
        
        .org-node-badge-neutral {
          background: var(--neutral-light, #f3f4f6);
          color: var(--neutral-dark, #374151);
        }
        
        .org-node-description {
          font-size: 0.85rem;
          color: var(--muted);
          line-height: 1.4;
          margin: 0;
        }
        
        /* Org chart library overrides */
        .orgchart {
          background: transparent !important;
        }
        
        .orgchart td {
          border: none !important;
        }
        
        .orgchart .lines {
          border-color: var(--border) !important;
        }
        
        .orgchart .downLine {
          background-color: var(--border) !important;
        }
        
        .orgchart .topLine {
          border-color: var(--border) !important;
        }
        
        .orgchart .leftLine,
        .orgchart .rightLine {
          border-color: var(--border) !important;
        }
        
        .orgchart .node {
          box-shadow: none !important;
        }
        
        .orgchart .node .title {
          background: transparent !important;
          border: none !important;
          padding: 0 !important;
        }
        
        .orgchart .node .content {
          border: none !important;
        }
        
        /* Expand/collapse buttons */
        .orgchart .edge {
          background: var(--surface) !important;
          border: 1px solid var(--border) !important;
          color: var(--foreground) !important;
        }
        
        .orgchart .edge:hover {
          background: var(--primary) !important;
          color: white !important;
        }
        
        @media (max-width: 768px) {
          .org-node {
            min-width: 150px;
            max-width: 180px;
            padding: 0.75rem;
          }
          
          .org-node-name {
            font-size: 0.85rem;
          }
          
          .org-node-description {
            font-size: 0.75rem;
          }
        }
      `}</style>
    </div>
  );
}
