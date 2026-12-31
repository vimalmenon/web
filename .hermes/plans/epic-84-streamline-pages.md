# Epic: COM-84 — Streamline Admin Pages

**Status**: Proposed  
**Priority**: High  
**Labels**: epic, refactor, admin, tech-debt

## Problem

Admin console has grown to **65+ page components** with significant duplication:

| Metric                   | Value |
| ------------------------ | ----- |
| Total page files         | 155   |
| .tsx page components     | 65    |
| BacklogPage.tsx lines    | 2,715 |
| OraclePage.tsx lines     | 1,393 |
| PoOverviewPage.tsx lines | 672   |

### Duplication Patterns

1. **Loading/Error states** — Repeated in 20+ pages

   ```typescript
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);
   ```

2. **Data fetching hooks** — Nearly identical useEffect patterns
3. **Page headers** — Repeated PageHeader + navigation
4. **Card layouts** — Same Card wrapper patterns
5. **Form handling** — Input validation patterns copied

## Solution

Extract shared primitives into `components/ui` and `lib/hooks`:

### 1. useAsyncData Hook

```typescript
// lib/hooks/useAsyncData.ts
function useAsyncData<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  // ...
}
```

### 2. PageLayout Component

```typescript
// components/ui/PageLayout.tsx
interface PageLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}
```

### 3. Consolidated Card Patterns

- `DataCard` — For entity display
- `FormCard` — For input forms
- `LoadingCard` — Skeleton wrapper

### 4. Shared Form Utilities

- Validation schemas
- Error message mapping
- Dirty state tracking

## Target Pages (Priority Order)

1. **PoOverviewPage** — 672 lines (Product Owner focus)
2. **OraclePage** — 1,393 lines (Oracle/scoping)
3. **BacklogPage** — 2,715 lines (Backlog management)
4. **WorkPage** — 806 lines (Work stories)
5. **EpicDetailPage** — 694 lines (Epic details)

## Acceptance Criteria

- [ ] Shared `useAsyncData` hook used in 5+ pages
- [ ] `PageLayout` component extracted
- [ ] Duplicated loading/error UI eliminated
- [ ] Card layout patterns consolidated
- [ ] No regression in functionality
- [ ] Visual regression tests pass

## Child Stories

1. COM-84a — Extract useAsyncData hook
2. COM-84b — Create PageLayout component
3. COM-84c — Refactor PoOverviewPage
4. COM-84d — Refactor OraclePage
5. COM-84e — Refactor BacklogPage

## Notes

Related: PR #933 (epic-ancestor-mapping) touches same files.
Coordinate to avoid conflicts.
