# oxlint + sort(exports) verification on admin UI barrel (COM-2116)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `a330bd2`

## oxlint on new/changed admin files

```text
$ cd apps/admin && npx oxlint --max-warnings 5 src
exit code: 0   (no errors, no warnings)
```

New/recent admin files included in the scan: `src/changed-components.manifest.ts`,
`src/changed-components.manifest.test.ts`, `src/test/responsiveA11y.ts`,
`src/test/responsiveA11y.test.ts`, `src/test-utils/responsiveClasses.ts`,
`src/test-utils/responsiveClasses.test.ts`, `src/compliance-tests/responsiveGrids.test.ts`, and
`src/components/ui/index.tsx`.

## sort(exports) on components/ui/index.tsx

```text
$ cd apps/admin && npx oxlint --format json src/components/ui/index.tsx
diagnostics: 0
```

```text
$ npx oxlint --fix src/components/ui/index.tsx
exit code: 0
```

- Barrel export order check: 18 `export … from '…'` statements; module specifiers sorted
  (`modules sorted: True`) and exported member names sorted within each statement
  (`export names sorted: True`); `sort/exports` reports no violations.
- `components/ui/index.tsx` SHA-256 before and after the oxlint `--fix` run is identical:
  `aaa2434071c3e9555c1080caaa012d53615f704660dea13e00913e8a4f63839c` — the barrel export order
  is unchanged by the run. `git status --short` is clean.

## Tests

```text
$ cd apps/admin && npx vitest run src/compliance-tests
 Test Files  7 passed (7)
      Tests  27 passed | 1 skipped (28)
exit code: 0
```

The skip is the pre-existing StoryRow shared-Callout follow-up. No source files were modified in
this verification step; only this report is added.
