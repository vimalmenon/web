import { ClipboardList, GitBranch, ListChecks, Map, Wand2 } from 'lucide-react';
import { TabLinks } from './Tabs';

export function PONav() {
  const tabs = [
    { label: 'Create Story', to: '/product-owner/create', icon: Wand2 },
    { label: 'Backlog', to: '/product-owner/backlog', icon: ClipboardList },
    { label: 'Readiness', to: '/product-owner/readiness', icon: ListChecks },
    { label: 'Roadmap', to: '/product-owner/roadmap', icon: Map },
    { label: 'Traceability', to: '/product-owner/traceability', icon: GitBranch },
  ];

  return (
    <TabLinks
      aria-label="Product owner pages"
      options={tabs}
      grow
      className="mb-4 flex-wrap sm:flex-nowrap"
    />
  );
}
