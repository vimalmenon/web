declare module '@dabeng/react-orgchart' {
  import { ComponentType } from 'react';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type AnyProps = Record<string, any>;

  export interface OrgChartProps {
    datasource?: AnyProps | AnyProps[];
    pan?: boolean;
    zoom?: boolean;
    draggable?: boolean;
    NodeTemplate?: ComponentType<AnyProps>;
  }

  export const OrgChart: ComponentType<OrgChartProps>;
}
