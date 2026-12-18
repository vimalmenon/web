# Compliance UI responsive-lint report (COM-1858)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `cd9d0d1`
Linter: `scripts/responsive-lint.mjs`

## Commands and captured output

Run from the admin app (`web/apps/admin`; the script lives at the repo root, so it is
invoked via `../../scripts/responsive-lint.mjs`):

```text
$ cd apps/admin && node ../../scripts/responsive-lint.mjs src
Responsive lint: 0 violation(s)
exit 0

$ node ../../scripts/responsive-lint.mjs src/components/ui/StoryRow.tsx
Responsive lint: 0 violation(s)
exit 0

$ node ../../scripts/responsive-lint.mjs src/components/ui/DataTable.tsx
Responsive lint: 0 violation(s)
exit 0
```

Run from the repo root (default target `apps/admin/src`):

```text
$ node scripts/responsive-lint.mjs
Responsive lint: 0 violation(s)
exit 0
```

(Note: invoking `node scripts/responsive-lint.mjs` with cwd `apps/admin` fails with
`ENOENT: no such file or directory, scandir 'apps/admin/src'` because the script resolves its
default target relative to the repo root; use `node ../../scripts/responsive-lint.mjs src` from
`apps/admin`.)

## Flagged compliance UI files

None. The linter scanned all non-test `.ts`/`.tsx` files under `apps/admin/src` and reported
**0 violations**; the allowlist is empty. Explicit focused scans of the changed compliance
components also reported 0 violations:

- `apps/admin/src/components/ui/StoryRow.tsx` — 0 violations
- `apps/admin/src/components/ui/DataTable.tsx` — 0 violations

## Violation categories checked

The linter reports violations under these categories (all currently clear):

1. arbitrary fixed pixel width (`w-[Npx]`, `min-w-[Npx]`)
2. bare grid column count without responsive prefix (`grid-cols-2`..`grid-cols-9` without a breakpoint prefix)
3. `whitespace-pre-wrap` without `break-words` or `break-all` on the same line
4. `w-fit`/`min-w-fit` without responsive prefix
5. `overflow-x-hidden`
6. bare `whitespace-nowrap`
7. bare `flex-nowrap` without `overflow-x-auto`
8. `truncate` without `min-w-0` or `max-w-*` constraint

## Files modified

None — this is a read-only capture step; no source files were changed.
