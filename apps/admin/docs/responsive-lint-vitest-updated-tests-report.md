# Responsive lint + full vitest verification for updated admin tests (COM-2112)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `80493d0`

## Responsive lint

```text
$ node scripts/responsive-lint.mjs
Responsive lint: 0 violation(s)
exit code: 0

$ cd apps/admin && node scripts/responsive-lint.mjs
Responsive lint (admin): 0 violation(s)
exit code: 0
```

## Vitest (all admin test files, including updated ones)

Updated test files from recent commits include `compliance-tests/complianceStates.test.tsx`,
`compliance-tests/responsiveGrids.test.ts`, `components/CaptureStatusPanel.test.tsx`,
`components/ScopeProfileTimeline.test.tsx`, `components/ui/Button.test.tsx`,
`components/ui/EmptyNote.test.tsx`, `components/ui/ErrorNote.test.tsx`,
`components/ui/PONav.test.tsx`, `components/ui/Skeleton.test.tsx`,
`components/ui/StoryRow.test.tsx`, `lib/api.test.ts`, `lib/oracle.test.ts`,
`pages/OraclePage.test.tsx`, `pages/TraceabilityPage.test.tsx`,
`test-utils/responsiveClasses.test.ts`.

```text
$ cd apps/admin && npx vitest run
 Test Files  128 passed (128)
      Tests  1133 passed | 1 skipped (1134)
   Duration  58.71s
exit code: 0
```

The single skipped test is the pre-existing StoryRow shared-Callout follow-up.

## Desktop-first / bare grid-pattern audit of test assertions

- No test asserts a desktop-first `max-sm:`/`max-md:`/`max-lg:`/`max-xl:`/`max-2xl:` override
  (grep across `apps/admin/src/**/*.test.ts*` → none).
- No test positively asserts a bare `grid-cols-N` multi-column class. The only references are
  negative guards (`DataTable.test.tsx` asserts no `.grid-cols-3`; `responsiveGrids.test.ts` asserts
  no bare `grid-cols-[2-9]`; `responsiveClasses.test.ts` asserts `assertResponsiveGrid` rejects
  unprefixed multi-column classes).
- `max-w-full` assertions in fluid-width tests are part of the mobile-first contract
  (`assertFullWidth` accepts `w-full` or `max-w-full`); `BacklogPage.test.tsx`'s `max-h-[60vh]`
  asserts the bounded scroll container height, not a desktop-first width override.

No source files modified in this verification step; only this report is added.
