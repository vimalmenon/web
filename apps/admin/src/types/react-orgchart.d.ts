declare module '@dabeng/react-orgchart' {
  import { ComponentType, CSSProperties, RefObject } from 'react';

  interface OrgChartNode {
    id: string | number;
    name?: string;
    role?: string;
    description?: string;
    tone?: string;
    to?: string;
    children?: OrgChartNode[];
  }

  interface OrgChartProps {
    datasource: OrgChartNode;
    pan?: boolean;
    zoom?: boolean;
    zoomoutLimit?: number;
    zoominLimit?: number;
    containerClass?: string;
    chartClass?: string;
    NodeTemplate?: ComponentType<{ nodeData: OrgChartNode }>;
    draggable?: boolean;
    collapsible?: boolean;
    multipleSelect?: boolean;
    onClickNode?: (event: React.MouseEvent, nodeData: OrgChartNode) => void;
    onClickChart?: (event: React.MouseEvent) => void;
    style?: CSSProperties;
  }

  interface OrgChartRef {
    expandAllNodes: () => void;
    exportTo: (filename: string, fileextension: 'png' | 'pdf') => void;
  }

  const OrgChart: ComponentType<OrgChartProps & { ref?: RefObject<OrgChartRef | null> }>;
  export default OrgChart;
  export { OrgChartNode, OrgChartProps, OrgChartRef };
}
