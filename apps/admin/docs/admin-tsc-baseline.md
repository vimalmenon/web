# Admin tsc --noEmit baseline report (COM-1958)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `d68178f`
Lane: mac2

## Command

`cd apps/admin && npx tsc --noEmit` runs TypeScript 7.0.2 from `apps/admin` devDependencies
with Node 26.12.1. From the repo root, the equivalent is `npx tsc -p apps/admin/tsconfig.json --noEmit`.

## Baseline result

Exit code: 0. Baseline type error count: 0. The full error list is empty: no files with errors
and no TypeScript error codes reported. Both stdout and stderr were empty.

```text
(no output)
```

## Comparison workflow

After any future fix, rerun `cd apps/admin && npx tsc --noEmit` and compare the exit code
and type error count with this baseline. Both must remain 0. If errors appear, list each as
`<file>(line,col): error TSxxxx: message`.

## Files

Only `apps/admin/docs/admin-tsc-baseline.md` was added. No source files, tsconfig files,
or lint rules changed.
