# Compliance-tests directory listing + vitest output evidence (COM-1040)

Captured from `web/apps/admin/src/compliance-tests/` on the mac4 lane (2026-12-30).

## Directory listing

```sh
ls -la apps/admin/src/compliance-tests
```

```
total 200
drwxr-xr-x@ 13 vimalmenon  staff    416 Dec 30 04:30 .
drwxr-xr-x@ 30 vimalmenon  staff    960 Dec 30 03:19 ..
-rw-r--r--@  1 vimalmenon  staff  14895 Dec 30 03:19 complianceBadge.test.tsx
-rw-r--r--@  1 vimalmenon  staff  21360 Dec 30 03:19 complianceResponsive.test.tsx
-rw-r--r--@  1 vimalmenon  staff   7437 Dec 30 04:30 complianceReuse.test.ts
-rw-r--r--@  1 vimalmenon  staff   6316 Dec 30 04:30 complianceReuseGaps.test.ts
-rw-r--r--@  1 vimalmenon  staff  13873 Dec 30 03:19 complianceStates.test.tsx
-rw-r--r--@  1 vimalmenon  staff   1466 Dec 30 03:19 focusRingToken.test.ts
-rw-r--r--@  1 vimalmenon  staff   1134 Dec 26 15:46 no-analytics.test.ts
-rw-r--r--@  1 vimalmenon  staff   2909 Dec 26 15:46 noRawFormControls.test.ts
-rw-r--r--@  1 vimalmenon  staff   5014 Dec 26 15:46 responsiveGrids.test.ts
-rw-r--r--@  1 vimalmenon  staff   1745 Dec 30 03:19 uiBarrel.test.ts
-rw-r--r--@  1 vimalmenon  staff    399 Dec 30 03:19 uiBarrel.ts
```

Summary: 10 test files (`*.test.ts` / `*.test.tsx`) + 1 non-test helper (`uiBarrel.ts`), 11 entries total.

## Vitest run output

```sh
cd apps/admin
npx vitest run src/compliance-tests
```

```
 RUN  v5.1.2 /Users/vimalmenon/code/vimalmenon.com/web-mac4/apps/admin


 Test Files  10 passed (10)
      Tests  80 passed | 1 skipped (81)
   Start at  04:57:04
   Duration  5.80s (import 70%, environment 13%, tests 8%, transform 7%, setup 1%)

EXIT=0
```

## Notes

- No files in `apps/admin/src/compliance-tests/` were modified; this evidence is documentation only.
- `complianceReuseGaps.test.ts` contains one skipped test (`it.skip`): "StoryRow inline Apollo review callout should reuse a shared Callout primitive — reason: no shared ui/* Callout/Panel primitive exists yet (follow-up COM-1862)". This is tracked as COM-1862 for extracting a shared Callout primitive. The suite name appears in the vitest output but one test is skipped (80 passed | 1 skipped).
