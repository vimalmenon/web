# Admin oxlint baseline report (COM-1947)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `e2c5459`
Lane: mac2

## Command

`cd apps/admin && npm run lint:baseline` runs `oxlint --format json . > docs/oxlint-baseline.json`
with oxlint 1.96.0 and Node 26.12.1. The admin `.oxlintrc.json` extends the root config.
The equivalent plain command, `npx oxlint --max-warnings 0 .`, also exits 0 with no output.

## Baseline result

Exit code 0: 0 errors, 0 warnings, and 0 diagnostics (`diagnostics: []`).
Oxlint scanned 272 files with 101 rules. No files failed.

```text
{ "diagnostics": [],
              "number_of_files": 272,
              "number_of_rules": 101,
              "threads_count": 16,
              "start_time": 13.343680461
            }
```

## Files

- `apps/admin/package.json` adds the `lint:baseline` script.
- `apps/admin/docs/oxlint-baseline.json` is the raw captured output to commit with this report.
  Its `start_time` timestamp field varies per run.
- `apps/admin/docs/admin-oxlint-baseline.md` is this report.

No production source files were modified, and no lint rules were disabled.
