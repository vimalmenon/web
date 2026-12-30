/**
 * Shared ui/* barrel for compliance tests.
 *
 * Re-exports the existing shared primitives from components/ui/index.tsx so
 * compliance tests import them from one place. No new primitives are defined
 * here — every export is the existing shared component.
 */
export {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  PageHeader,
  PONav,
  Skeleton,
  SummaryBlock,
} from '../components/ui/index';
