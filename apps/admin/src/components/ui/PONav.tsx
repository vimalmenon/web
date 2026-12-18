import { GitBranch, Info, LayoutGrid, Map, ScanSearch, Target } from 'lucide-react';
import { useState } from 'react';
import { TabLinks } from './Tabs';

export function PONav() {
  const [expanded, setExpanded] = useState(true);
  const tabs = [
    { label: 'Overview', to: '/product-owner/overview', icon: LayoutGrid },
    { label: 'Coverage', to: '/product-owner/coverage', icon: ScanSearch },
    { label: 'Focus', to: '/product-owner/focus', icon: Target },
    { label: 'Roadmap', to: '/product-owner/roadmap', icon: Map },
    { label: 'Traceability', to: '/product-owner/traceability', icon: GitBranch },
    { label: 'About', to: '/about', icon: Info },
  ];

  return (
    <div className="sticky top-14 z-20 mb-4 bg-background">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="po-nav-panel"
        aria-label={expanded ? 'Collapse Product Owner pages' : 'Expand Product Owner pages'}
        onClick={() => setExpanded((v) => !v)}
        className="mb-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-muted sm:w-auto"
      >
        {expanded ? 'Hide pages' : 'Show pages'}
      </button>
      <div id="po-nav-panel" hidden={!expanded}>
        <TabLinks aria-label="Product owner pages" options={tabs} />
      </div>
    </div>
  );
}

// TODO(responsive-audit, COM-2146): Audited PONav.tsx against the 375px
// mobile-first, no-horizontal-scroll, responsive-grid, and 44px touch-target rules.
// The toggle uses min-h-11 and is full-width below sm. PONav delegates tab rendering to TabLinks.
// TabLinks uses min-h-11 for 44px minimum touch targets and confines horizontal
// scrolling to its w-full max-w-full gap-1 overflow-x-auto container.
// The focus ring uses focus-visible:outline-2 focus-visible:outline-offset-2
// focus-visible:outline-primary. No fixed pixel widths or bare grid-cols-N classes.
// node scripts/responsive-lint.mjs passes with 0 violations.

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// PONav.tsx (audit 2026-12-18, before the toggle was added). Findings for
// TabLinks in `./Tabs.tsx`:
// - Contrast failure: TabLinks container `border-border` #e2e8f0 on
//   `bg-surface` #ffffff = 1.23:1 and on `bg-background` #f3f7fa = 1.14:1
//   (< 3:1 UI boundary).
// - Passing: inactive `text-muted` on `bg-surface` 4.76:1, active
//   `text-primary-foreground` on `bg-primary` 5.03:1, focus outline-primary on
//   surface/background 5.36:1 / 4.97:1.
// - Colour-only signalling violation: the active tab is distinguished from
//   inactive tabs only by colour/background fill (`bg-primary
//   text-primary-foreground` vs `text-muted`); there is no non-colour visual
//   cue (underline, icon, weight change). NavLink adds aria-current and labels
//   are text, so screen readers are covered, but sighted colour-blind users
//   have no non-colour active indicator.
