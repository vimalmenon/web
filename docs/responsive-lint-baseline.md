# Responsive lint script baseline (COM-218)

## Script location

- Confirmed path: `scripts/responsive-lint.mjs` (there is no `responsive-lint.mjs` at the repo root).
- Run from the `web` repo root so the default target directory `apps/admin/src` resolves:

```sh
cd ~/code/vimalmenon.com/web-mac4
node scripts/responsive-lint.mjs
```

## Recorded baseline

- Command: `node scripts/responsive-lint.mjs`
- Exit code: **0**
- Output: `Responsive lint: 0 violation(s)`
- Violation count: **0**

## Violations (file and rule)

None. No files or rules were reported.

## Self-check

`node scripts/responsive-lint.mjs --selfcheck` also exits **0** and reports all eight rules `OK`:

- arbitrary fixed pixel width
- bare grid column count without responsive prefix
- whitespace-pre-wrap without break-words or break-all
- w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto)
- overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide)
- bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped)
- bare flex-nowrap without overflow-x-auto
- truncate without min-w-0 or max-w-\* constraint (flex child needs min-w-0 to shrink)
