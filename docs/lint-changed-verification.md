# lint-changed verification (COM-156)

Verified `scripts/lint-changed.mjs` on this branch and temporary branches against
`origin/main...HEAD`.

## Unit tests

Command:

```sh
node --test scripts/lint-changed.test.mjs
```

Result: **13 passed, 0 failed** — covers diff filtering, ACMR deletion
exclusion, empty/non-lintable diffs, argv arrays (including paths with spaces),
clean-branch success, prettier failure propagation, oxlint failure propagation,
and tool spawn errors.

## Manual verification results

| Scenario                 | Command                                                                  | Exit | Result                                                                                            |
| ------------------------ | ------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------- |
| Empty diff               | `node scripts/lint-changed.mjs` (branch at `origin/main`)                | 0    | `lint-changed: no lintable changed files`; no tool invoked                                        |
| Clean branch             | `node scripts/lint-changed.mjs` (script + tests formatted)               | 0    | `oxlint` passed; `prettier --check` reported all matched files use Prettier code style            |
| Unformatted changed file | temporary commit adding `scratch-dirty.ts` (`export const dirty=1`)      | 1    | `prettier --check` failed (`scratch-dirty.ts`); script printed `prettier --check failed (exit 1)` |
| Oxlint violation         | temporary commit adding formatted `scratch-lint-bad.ts` with `debugger;` | 1    | oxlint reported `eslint(no-debugger)`; prettier passed; script printed `oxlint failed (exit 1)`   |

The temporary branches used for the dirty and oxlint checks were deleted after
verification; only `scripts/lint-changed.mjs` and its tests remain changed.
