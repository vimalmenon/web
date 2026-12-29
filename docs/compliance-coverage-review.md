# Compliance tests changed-file coverage review (COM-149)

Date: 2026-12-29
Repo: `vimalmenon/web`
Scope: changed compliance test files

- `apps/admin/src/compliance-tests/complianceBadge.test.tsx`
- `apps/admin/src/compliance-tests/complianceResponsive.test.tsx`
- `apps/admin/src/compliance-tests/complianceStates.test.tsx`
- `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`

## Command

```sh
cd apps/admin
npx vitest run \
  src/compliance-tests/complianceBadge.test.tsx \
  src/compliance-tests/complianceResponsive.test.tsx \
  src/compliance-tests/complianceStates.test.tsx \
  src/compliance-tests/complianceReuseGaps.test.ts \
  --coverage --coverage.reporter=text --coverage.reporter=json-summary
```

Result: **4 test files passed; 16 tests passed, 1 skipped (17)**.

## Coverage review (files exercised by the four compliance test files)

| File                                                      | Statements | Branches | Functions | Lines  | Status                              |
| --------------------------------------------------------- | ---------- | -------- | --------- | ------ | ----------------------------------- |
| `apps/admin/src/components/FocusManagement.tsx`           | 46.15%     | 67.92%   | 36.36%    | 50%    | **Under 70%**                       |
| `apps/admin/src/components/ScopeAllocationProposals.tsx`  | 59.64%     | 54.16%   | 53.33%    | 68.75% | **Under 70%**                       |
| `apps/admin/src/components/ui/StoryRow.tsx`               | 53.33%     | 46.47%   | 50%       | 53.84% | **Under 70%**                       |
| `apps/admin/src/components/ui/Badge.tsx`                  | 80%        | 57.14%   | 50%       | 80%    | **Under 70% (branches, functions)** |
| `apps/admin/src/components/ui/internal/form-controls.tsx` | 69.56%     | 49.09%   | 54.54%    | 66.66% | **Under 70%**                       |
| `apps/admin/src/components/ui/internal/layout.tsx`        | 72.22%     | 63.88%   | 83.33%    | 80%    | **Under 70% (branches)**            |
| `apps/admin/src/components/ui/ErrorNote.tsx`              | 100%       | 100%     | 100%      | 100%   | Pass                                |
| `apps/admin/src/components/ui/Button.tsx`                 | 100%       | 100%     | 100%      | 100%   | Pass                                |
| `apps/admin/src/components/ui/PageHeader.tsx`             | 100%       | 100%     | 100%      | 100%   | Pass                                |
| `apps/admin/src/components/ui/Card.tsx`                   | 100%       | 100%     | 100%      | 100%   | Pass                                |
| `apps/admin/src/components/ui/Skeleton.tsx`               | 85.71%     | 85.71%   | 100%      | 85.71% | Pass                                |

Note: the coverage report also contains 0%-covered modules pulled in transitively through the UI barrel (e.g. Tabs, dialog, dropdown-menu, pages) that these four focused compliance test files do not exercise; they are not changed compliance-test targets in this review.

## Files under 70% coverage (identified)

1. `apps/admin/src/components/FocusManagement.tsx` — 46.15% statements / 67.92% branches / 36.36% functions / 50% lines
2. `apps/admin/src/components/ScopeAllocationProposals.tsx` — 59.64% statements / 54.16% branches / 53.33% functions / 68.75% lines
3. `apps/admin/src/components/ui/StoryRow.tsx` — 53.33% statements / 46.47% branches / 50% functions / 53.84% lines
4. `apps/admin/src/components/ui/Badge.tsx` — 57.14% branches / 50% functions (statements and lines are 80%)
5. `apps/admin/src/components/ui/internal/form-controls.tsx` — 69.56% statements / 49.09% branches / 54.54% functions / 66.66% lines
6. `apps/admin/src/components/ui/internal/layout.tsx` — 63.88% branches (other metrics >= 70%)

No production source or compliance-test files were modified by this review; it is a read-only coverage review.
