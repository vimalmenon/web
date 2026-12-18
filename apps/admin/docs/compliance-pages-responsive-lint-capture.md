# Compliance pages responsive-lint capture (COM-1976)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `3db10a94ebb0f76c34f5110090422305f95f5685`
Linter: `scripts/responsive-lint.mjs` (run from the repo root)

## Commands and captured output

Default target (`apps/admin/src`):

```text
$ node scripts/responsive-lint.mjs
Responsive lint: 0 violation(s)
exit code: 0
```

Explicit target:

```text
$ node scripts/responsive-lint.mjs apps/admin/src
Responsive lint: 0 violation(s)
exit code: 0
```

Self-check:

```text
$ node scripts/responsive-lint.mjs --selfcheck
arbitrary fixed pixel width: OK
bare grid column count without responsive prefix: OK
whitespace-pre-wrap without break-words or break-all: OK
w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto): OK
overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide): OK
bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped): OK
bare flex-nowrap without overflow-x-auto: OK
truncate without min-w-0 or max-w-* constraint (flex child needs min-w-0 to shrink): OK
exit code: 0
```

## Findings

Exit code of the lint run: **0**.

`Compliance*.tsx` findings: **None.** The glob search under `apps/admin` (excluding
`node_modules`) and the repo-wide search of tracked files both returned 0 matches:

```text
$ find apps/admin -name 'Compliance*.tsx' -not -path '*/node_modules/*' | wc -l
0
$ git ls-files | grep -E '(^|/)Compliance[^/]*\.tsx$' | wc -l
0
```

No lint findings reference a `Compliance*.tsx` file, so there are no `file:line` entries
to list. The only compliance-related tracked files are test/helper files under
`apps/admin/src/compliance-tests/` (skipped by the linter as test files) and docs under
`apps/admin/docs/`.

## Inventory cross-check

The Compliance pages inventory is produced by sibling stories (COM-1894 / COM-1974 /
COM-1978 / COM-1980) and is not yet present on main. Expected cross-check values:

- Matching `Compliance*.tsx` pages: `[]` (count: 0).
- Responsive-lint violations: 0, with an empty allowlist.

This capture is stored in `apps/admin/docs/` alongside where the inventory is expected
so both can be compared line by line.

## Files modified

None by the lint run — this was a read-only capture. `git status --short` was clean
before this report was added. The only change in this PR is this new report.
