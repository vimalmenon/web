# Compliance tests directory listing (COM-1010)

Captured from `web/apps/admin/src/compliance-tests/` on the mac2 lane.

## Directory listing

```
total 200
drwxr-xr-x@ 13 vimalmenon  staff    416 Dec 30 03:20 .
drwxr-xr-x@ 30 vimalmenon  staff    960 Dec 30 02:48 ..
-rw-r--r--@  1 vimalmenon  staff  14895 Dec 30 01:26 complianceBadge.test.tsx
-rw-r--r--@  1 vimalmenon  staff  21360 Dec 29 22:48 complianceResponsive.test.tsx
-rw-r--r--@  1 vimalmenon  staff   5309 Dec 30 03:20 complianceReuse.test.ts
-rw-r--r--@  1 vimalmenon  staff   4697 Dec 30 02:09 complianceReuseGaps.test.ts
-rw-r--r--@  1 vimalmenon  staff  13873 Dec 29 22:48 complianceStates.test.tsx
-rw-r--r--@  1 vimalmenon  staff   1466 Dec 29 17:03 focusRingToken.test.ts
-rw-r--r--@  1 vimalmenon  staff   1134 Dec 19 01:17 no-analytics.test.ts
-rw-r--r--@  1 vimalmenon  staff   2909 Dec 29 15:42 noRawFormControls.test.ts
-rw-r--r--@  1 vimalmenon  staff   5014 Dec 29 15:42 responsiveGrids.test.ts
-rw-r--r--@  1 vimalmenon  staff   1745 Dec 30 00:22 uiBarrel.test.ts
-rw-r--r--@  1 vimalmenon  staff    399 Dec 28 17:13 uiBarrel.ts
```

## Summary

- **10 test files** (`.test.tsx` / `.test.ts`):
  1. `complianceBadge.test.tsx`
  2. `complianceResponsive.test.tsx`
  3. `complianceReuse.test.ts`
  4. `complianceReuseGaps.test.ts`
  5. `complianceStates.test.tsx`
  6. `focusRingToken.test.ts`
  7. `no-analytics.test.ts`
  8. `noRawFormControls.test.ts`
  9. `responsiveGrids.test.ts`
  10. `uiBarrel.test.ts`
- **1 non-test helper** (`uiBarrel.ts`) — shared helper used by `uiBarrel.test.ts`

This listing supersedes the earlier "four known files" premise. The directory now contains 10 compliance test files plus one helper.

## Acceptance criteria

✅ A directory listing of `web/apps/admin/src/compliance-tests` is captured from the real directory
✅ The listing shows every file present in that directory, including non-test helpers such as `uiBarrel.ts`
✅ The captured listing includes at least the seven known test files (it includes 10)
