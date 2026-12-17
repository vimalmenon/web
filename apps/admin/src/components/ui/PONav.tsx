import { GitBranch, LayoutGrid, Map, ScanSearch, Target } from 'lucide-react';
import { TabLinks } from './Tabs';

export function PONav() {
  const tabs = [
    { label: 'Overview', to: '/product-owner/overview', icon: LayoutGrid },
    { label: 'Coverage', to: '/product-owner/coverage', icon: ScanSearch },
    { label: 'Focus', to: '/product-owner/focus', icon: Target },
    { label: 'Roadmap', to: '/product-owner/roadmap', icon: Map },
    { label: 'Traceability', to: '/product-owner/traceability', icon: GitBranch },
  ];

  return (
    <div className="sticky top-14 z-20 mb-4 bg-background">
      <TabLinks aria-label="Product owner pages" options={tabs} />
    </div>
  );
}
