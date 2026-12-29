import { Breadcrumb } from './Breadcrumb';
import {
  DEFAULT_BREADCRUMB_TRAIL,
  useBreadcrumbs,
  type BreadcrumbSegment,
} from '../context/BreadcrumbContext';

export interface BreadcrumbsProps {
  /** Trail used when no page has set one (e.g. nav-derived fallback). */
  fallbackTrail?: BreadcrumbSegment[];
  className?: string;
}

/**
 * Single breadcrumb renderer. Consumes the shared BreadcrumbContext trail;
 * pages only declare their trail via useBreadcrumbTrail().
 */
export function Breadcrumbs({ fallbackTrail, className }: BreadcrumbsProps) {
  const { trail, hasTrail } = useBreadcrumbs();
  const resolved = hasTrail ? trail : (fallbackTrail ?? trail);
  const segments = resolved.length > 0 ? resolved : DEFAULT_BREADCRUMB_TRAIL;

  return (
    <div className={className}>
      <Breadcrumb items={segments.map(({ label, to }) => ({ label, href: to }))} />
    </div>
  );
}

export default Breadcrumbs;
