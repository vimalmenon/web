import { ClipboardList, FilePlus, Info, Layers3, LayoutGrid } from 'lucide-react';
import { useState } from 'react';
import { focusRing } from '../../lib/focusRing';
import { STORY_STATE } from '../../lib/po';
import { TabLinks } from './index';

export function PONav() {
  const [expanded, setExpanded] = useState(true);
  const tabs = [
    { label: 'Overview', to: '/team/product-owner/overview', icon: LayoutGrid },
    { label: 'Epics', to: '/team/product-owner/epics', icon: Layers3 },
    { label: STORY_STATE.BACKLOG, to: '/stories/backlog', icon: ClipboardList },
    { label: 'Create', to: '/stories/create', icon: FilePlus },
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
        className={`mb-2 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-muted sm:w-auto ${focusRing}`}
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

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
