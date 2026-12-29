declare module '@dabeng/react-orgchart' {
  import { ComponentType, ReactNode } from 'react';

  export interface OrgChartProps {
    datasource?: any;
    pan?: boolean;
    zoom?: boolean;
    draggable?: boolean;
    NodeTemplate?: ComponentType<any>;
    [key: string]: any;
  }

  export const OrgChart: ComponentType<OrgChartProps>;
}
