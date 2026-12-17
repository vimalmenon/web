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

// TODO(responsive-audit, COM-2146): Audited PONav.tsx against the 375px
// mobile-first, no-horizontal-scroll, responsive-grid, and 44px touch-target rules.
// Compliant — no violations found. PONav delegates rendering to TabLinks in ./Tabs.
// TabLinks uses min-h-11 for 44px minimum touch targets and confines horizontal
// scrolling to its w-full max-w-full gap-1 overflow-x-auto container.
// The focus ring uses focus-visible:outline-2 focus-visible:outline-offset-2
// focus-visible:outline-primary. No fixed pixel widths or bare grid-cols-N classes.
// node scripts/responsive-lint.mjs passes with 0 violations.
