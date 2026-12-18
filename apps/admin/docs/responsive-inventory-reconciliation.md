# Responsive inventory reconciliation (COM-1985)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `511072f`
Linter: `scripts/responsive-lint.mjs`

## Commands and captured output

Run from the repo root with Node 26.12.1 (default lint target: `apps/admin/src`):

```text
$ node scripts/responsive-lint.mjs
Responsive lint: 0 violation(s)
exit 0

$ node scripts/responsive-lint.mjs --selfcheck
arbitrary fixed pixel width: OK
bare grid column count without responsive prefix: OK
whitespace-pre-wrap without break-words or break-all: OK
w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto): OK
overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide): OK
bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped): OK
bare flex-nowrap without overflow-x-auto: OK
truncate without min-w-0 or max-w-* constraint: OK
exit 0
```

Self-check result: **all 8 rules: OK**.

## Inventory cross-check

- **Fixed pixel widths:** COM-1844 recorded seven Prettier-only non-compliance files and no
  lint findings; COM-1932 recorded zero remaining `w-[Npx]` / `min-w-[Npx]` findings.
  `rg '(^|[^-])(w|min-w)-\[[0-9]' apps/admin/src -g '*.ts' -g '*.tsx'` returned no matches.
- **Bare grid columns:** COM-1850 sorted barrel exports (no grid changes). COM-1913
  (`ScopeAllocationEditor`) and COM-1915 (`StorySpecs`) use `grid-cols-1` with
  `sm:grid-cols-2` and `lg:grid-cols-3`; COM-1917 added a `StoryRow` guard test.
  `rg -P '(?<![\w:])grid-cols-[2-9]' apps/admin/src -g '*.tsx' -g '!*.test.tsx' -g '!*.spec.tsx'`
  returned no matches.
- **Non-reflowing wide tables:** As recorded in COM-1935, the only `<table>` in admin TSX
  is at `apps/admin/src/components/ui/DataTable.tsx:87`. Its `overflow-x-auto` wrapper
  (line 86) sits inside an `overflow-hidden` root (line 85).
  `npm run test -- src/components/ui/DataTable.test.tsx` from `apps/admin` verified the
  wrapper (7 tests passed, exit 0).
- **Compliance filename note:** There are **0 production `Compliance*.tsx` files** in
  `apps/admin/src`, so no lint finding can reference that filename pattern. The inventory
  entry maps to the shared `apps/admin/src/components/ui/StoryRow.tsx` and
  `apps/admin/src/components/ui/DataTable.tsx` components. Compliance tests live in
  `apps/admin/src/compliance-tests/`. This is a filename note, not a lint gap.

## Discrepancies

None. No lint finding references `Compliance*.tsx`, and no inventory finding is missing
from the lint output: none of the three categories has an outstanding violation.

Lint gap status: **none for the three checked categories**. Of the eight rules, fixed widths
and bare grids are checked directly; overflow-related rules check patterns that can affect
tables but do not require a table wrapper. The source and wrapper test verify that part of
the table inventory. The linter is static and best-effort; the Playwright 375px `scrollWidth`
gate remains authoritative for rendered overflow.

## Reconciliation summary

- Lint findings referencing `Compliance*.tsx`: **0**
- Inventory findings checked: **3 categories (+ 1 no-file note)**
- Matched: **3**
- Unmatched / lint gaps: **0**
- Discrepancies: **0**

| Category                  | Inventory source                       | Inventory finding                        | Lint rule/count                | Status |
| ------------------------- | -------------------------------------- | ---------------------------------------- | ------------------------------ | ------ |
| Fixed pixel widths        | COM-1844, COM-1932                     | 0 matches in admin TS/TSX                | Arbitrary fixed pixel width: 0 | MATCH  |
| Bare `grid-cols-[2-9]`    | COM-1850, COM-1913, COM-1915, COM-1917 | 0 unprefixed grids in non-test admin TSX | Bare grid column count: 0      | MATCH  |
| Non-reflowing wide tables | COM-1935                               | 1 table, already wrapped; 0 unwrapped    | Overflow-related violations: 0 | MATCH  |

## Files modified

Only `apps/admin/docs/responsive-inventory-reconciliation.md` was added; no source files
were changed.
