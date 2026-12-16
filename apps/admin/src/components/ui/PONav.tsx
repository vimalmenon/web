import {
  ClipboardList,
  GitBranch,
  LayoutGrid,
  ListChecks,
  Map,
  ScanSearch,
  Target,
  Wand2,
} from 'lucide-react';
import { TabLinks } from './Tabs';

export function PONav() {
  const tabs = [
    { label: 'Overview', to: '/product-owner/overview', icon: LayoutGrid },
    { label: 'Create Story', to: '/product-owner/create', icon: Wand2 },
    { label: 'Backlog', to: '/product-owner/backlog', icon: ClipboardList },
    { label: 'Readiness', to: '/product-owner/readiness', icon: ListChecks },
    { label: 'Coverage', to: '/product-owner/coverage', icon: ScanSearch },
    { label: 'Focus', to: '/product-owner/focus', icon: Target },
    { label: 'Roadmap', to: '/product-owner/roadmap', icon: Map },
    { label: 'Traceability', to: '/product-owner/traceability', icon: GitBranch },
  ];

  return (
    <div className="sticky top-14 z-20 mb-4 bg-background">
      <TabLinks
        aria-label="Product owner pages"
        options={tabs}
        scrollable
        className="max-w-full sm:gap-0"
      />
    </div>
  );
}
