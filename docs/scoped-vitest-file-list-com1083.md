# Scoped vitest file list for four compliance tests (COM-1083)

Command:

```sh
cd apps/admin
npx vitest run \
  src/compliance-tests/complianceBadge.test.tsx \
  src/compliance-tests/complianceResponsive.test.tsx \
  src/compliance-tests/complianceStates.test.tsx \
  src/compliance-tests/complianceReuseGaps.test.ts
```

## Printed file paths (sorted)

1. `src/compliance-tests/complianceBadge.test.tsx`
2. `src/compliance-tests/complianceResponsive.test.tsx`
3. `src/compliance-tests/complianceReuseGaps.test.ts`
4. `src/compliance-tests/complianceStates.test.tsx`

## Verification

- Scoped vitest run completes and prints exactly four file paths: **met**
- The four printed paths are recorded in sorted order: **met**
