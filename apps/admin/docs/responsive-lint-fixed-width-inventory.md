# Responsive-lint fixed-width violation inventory (COM-2790)

Date: 2026-12-19
Repo: `vimalmenon/web` @ `08a043d`
Linter: `apps/admin/scripts/responsive-lint.mjs` (admin copy) and `scripts/responsive-lint.mjs` (repo root)
Follow-up parent: COM-2084 — Fix fixed pixel width violations in admin TSX

## Commands run and captured output

Run from `apps/admin` with Node 26.12.1:

```text
$ cd apps/admin && node scripts/responsive-lint.mjs
Responsive lint (admin): 0 violation(s)
exit code: 0
```

Run from the repo root:

```text
$ node scripts/responsive-lint.mjs
Responsive lint: 0 violation(s)
exit code: 0
```

Cross-check for fixed pixel widths in non-test admin sources:

```text
$ grep -rnE '(min-|max-)?w-\[[0-9]+px\]' apps/admin/src --include='*.tsx' --include='*.ts' --exclude='*.test.ts' --exclude='*.test.tsx'
(no matches; exit code 1 because no files matched)
```

## Reported inventory

- Reported TSX/TS files: **0**
- Reported fixed pixel width classes (e.g. `w-[720px]`, `min-w-[240px]`, `max-w-[960px]`): **0**
- Reported bare grid column classes (`grid-cols-[2-9]`): **0**
- Reported table overflow violations: **0**
- Reported `whitespace-pre-wrap` without `break-words` violations: **0**

The linter output had no per-file or per-class entries at commit `08a043d`. No
fixed-width violations are outstanding in `apps/admin/src` at this commit.

## Working checklist (one TSX file -> exactly one follow-up fix story)

Each row lists one reported TSX file, its reported fixed pixel width classes,
and the single follow-up fix story that owns it. Rows are ordered by reported
file path. If the linter later reports files, add one row per file and assign
each file to exactly one follow-up story; do not assign one file to two stories.

| Order | Reported TSX file | Fixed pixel width classes | Follow-up fix story                                        |
| ----- | ----------------- | ------------------------- | ---------------------------------------------------------- |
| —     | _(none reported)_ | _(none)_                  | _(no file to map — responsive-lint reported 0 violations)_ |

## Follow-up story mapping

The follow-up stories in COM-2791..COM-2808 each say "the first/second/third
reported admin TSX file". Because this inventory reports 0 files, there is no
file to map to any of them from this run. Re-run
`cd apps/admin && node scripts/responsive-lint.mjs` before starting any
follow-up story; only assign a file if the linter lists it as a violation.

| Follow-up story | Planned scope                                                              | Mapped TSX file from this inventory |
| --------------- | -------------------------------------------------------------------------- | ----------------------------------- |
| COM-2791        | Replace fixed pixel widths in the first reported file                      | None (0 reported files)             |
| COM-2792        | Replace fixed pixel widths in the second reported file                     | None (0 reported files)             |
| COM-2793        | Replace fixed pixel widths in the third reported file                      | None (0 reported files)             |
| COM-2794        | Wrap wide tables in overflow-x-auto in the first reported file             | None (0 reported files)             |
| COM-2795        | Wrap wide tables in overflow-x-auto in the second reported file            | None (0 reported files)             |
| COM-2796        | Wrap wide tables in overflow-x-auto in the third reported file             | None (0 reported files)             |
| COM-2797        | Add vitest component tests for the first changed component                 | None (0 reported files)             |
| COM-2798        | Add vitest component tests for the second changed component                | None (0 reported files)             |
| COM-2799        | Add vitest component tests for the third changed component                 | None (0 reported files)             |
| COM-2800        | Verify touch targets and button sizing in the first changed TSX file       | None (0 reported files)             |
| COM-2801        | Verify touch targets and button sizing in the second changed TSX file      | None (0 reported files)             |
| COM-2802        | Verify touch targets and button sizing in the third changed TSX file       | None (0 reported files)             |
| COM-2803        | Fix accessibility and contrast in the first changed TSX file               | None (0 reported files)             |
| COM-2804        | Fix accessibility and contrast in the second changed TSX file              | None (0 reported files)             |
| COM-2805        | Fix accessibility and contrast in the third changed TSX file               | None (0 reported files)             |
| COM-2806        | Replace hand-rolled markup with shared ui/* in the first changed TSX file  | None (0 reported files)             |
| COM-2807        | Replace hand-rolled markup with shared ui/* in the second changed TSX file | None (0 reported files)             |
| COM-2808        | Replace hand-rolled markup with shared ui/* in the third changed TSX file  | None (0 reported files)             |

## Acceptance criteria mapping

- **responsive-lint runs successfully from web/apps/admin and its output is captured:** PASS — `cd apps/admin && node scripts/responsive-lint.mjs` printed `Responsive lint (admin): 0 violation(s)` and exited 0; captured above (root script also 0).
- **Every reported file and fixed pixel width class is listed in the checklist:** PASS — the linter reported 0 files and 0 fixed pixel width classes, and the checklist records the empty inventory explicitly.
- **The checklist is ordered so each file maps to exactly one follow-up fix story:** PASS — the checklist is ordered by reported file path and contains no file rows because 0 files were reported; the follow-up mapping table records that no file maps to any follow-up story from this run.

## Files modified

Only this documentation file (`apps/admin/docs/responsive-lint-fixed-width-inventory.md`) was added; no source files, tests, lint scripts, or `.prettierrc` were changed.
