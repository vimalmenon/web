# UI Standard Violations Findings Log

## Scope

This document is a **documentation-only capture step**. It records UI standard violations identified by the compliance test suite as follow-up items for future remediation.

**No source or test files were modified** in creating this log. All violations are recorded as follow-up items to be addressed in separate stories.

## Violations Table

| Test name | Offending file | Violation summary | Standard tag | Follow-up status |
|-----------|----------------|-------------------|--------------|------------------|

## Standards Reference

The compliance tests enforce the following UI standards:

- **Mobile-first 375px**: All layouts must be responsive and usable at 375px viewport width with no horizontal scroll
- **>=44px touch targets**: Interactive elements must have minimum 44px touch targets for mobile usability
- **WCAG AA semantics/ARIA**: Components must meet WCAG AA accessibility standards for semantics and ARIA attributes
- **Shared ui/* barrel reuse**: Components should reuse shared primitives from `apps/admin/src/components/ui/` rather than hand-rolling equivalent functionality
