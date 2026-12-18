# Admin UI compliance test suite

**Purpose:** Verify that the admin UI reuses shared primitives instead of hand-rolled markup.

## Compliance components

The compliance components are the shared primitives in `apps/admin/src/components/ui/`,
not a separate `apps/admin/src/components/compliance/` directory.

- Key primitives: Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, Skeleton, StoryRow, DataTable.
- Other shared primitives: Avatar, Breadcrumb, FormControls, KpiStrip, PONav, ReadinessIndicator, RelatedLinks, StoriesNav, StorySpecs, Tabs, Textarea.

## Test files

The compliance suite lives in `apps/admin/src/compliance-tests/`:

- `complianceStates.test.tsx` — tests EmptyNote, ErrorNote, and Skeleton reuse across empty, error, and loading states.
- `complianceReuseGaps.test.ts` — audits StoryRow for shared-primitive reuse (skipped follow-up tracked for a shared Callout primitive).
- `uiBarrel.test.ts` — asserts that the barrel re-exports Badge, Button, Card, EmptyNote, ErrorNote, PageHeader, and Skeleton by reference identity.
- `uiBarrel.ts` — thin re-export barrel that the compliance tests import from; not a test.

Each shared primitive also has a colocated suite under `apps/admin/src/components/ui/*.test.tsx`.

## Run the suite

From `apps/admin/` (verified: 3 files, 12 tests passed, 1 skipped):

```sh
npx vitest run src/compliance-tests
```

From the repo root:

```sh
npx vitest run --config apps/admin/vitest.config.ts apps/admin/src/compliance-tests
```

With coverage, from `apps/admin/`:

```sh
npx vitest run src/compliance-tests --coverage
```

**Note:** `components/compliance/` does not exist; `src/components/ui/` and `src/compliance-tests/` are the canonical locations within `apps/admin/`.
