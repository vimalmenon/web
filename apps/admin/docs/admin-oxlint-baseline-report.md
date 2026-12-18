# Admin oxlint baseline report (COM-1946)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `ad3f254`
Linter: `oxlint 1.96.0`

## Configuration

`apps/admin/.oxlintrc.json` extends the root `.oxlintrc.json`. Its `ignorePatterns` are
`node_modules/*`, `dist/*`, and `verify-tailwind.tmp.mjs`. It disables
`sort/destructuring-properties`, `sort/import-members`, `sort/object-properties`, and
`typescript/explicit-function-return-type`.

## Commands and captured output

Linter version:

```text
$ npx oxlint@1.96.0 --version
Version: 1.96.0
```

Commands A–D were run from `apps/admin`. Exit codes are shown separately from command output.

### A. Admin source

No diagnostics were printed by the default invocation. The JSON output below is excerpted.

```text
$ npx oxlint@1.96.0 src
exit code: 0

$ npx oxlint@1.96.0 -f json src
{ "diagnostics": [], "number_of_files": 266, "number_of_rules": 101, ... }
exit code: 0
```

### B. Entire admin app

The JSON output reported `number_of_files: 272` and `diagnostics: []`.

```text
$ npx oxlint@1.96.0 .
exit code: 0

$ npx oxlint@1.96.0 -f json .
exit code: 0
```

### C. Unused variables with zero warning tolerance

The run reported `diagnostics: []` across 266 files.

```text
$ npx oxlint@1.96.0 -D no-unused-vars --max-warnings 0 src
exit code: 0
```

### D. Admin lint script

The package script runs `oxlint --max-warnings 5` and reported no warnings.

```text
$ npm run lint
exit code: 0
```

### E. Repo-root invocation

The first command printed no output. Both commands were run from the repo root.

```text
$ npx oxlint@1.96.0 apps/admin/src
exit code: 0

$ npx oxlint@1.96.0 --config apps/admin/.oxlintrc.json apps/admin/src
exit code: 0
```

## Baseline result

**Zero oxlint errors and zero warnings** across 266 files under `apps/admin/src`
(272 files when linting all of `apps/admin`). There is no baseline error list to fix.
The follow-up stories for unused variables/imports, React hook dependencies, sorted exports,
and accessibility lint have no pre-existing oxlint diagnostics under the current config.

## Pre-existing suppression comments

These comments are not oxlint diagnostics; they are recorded for follow-up context only.

- `apps/admin/src/components/OracleParametersSection.tsx:40` —
  `// eslint-disable-next-line react-hooks/exhaustive-deps`
- `apps/admin/src/components/ScopeProfileTimeline.tsx:47` —
  `// eslint-disable-next-line react-hooks/exhaustive-deps`
- `apps/admin/src/pages/OraclePage.tsx:260` — `// eslint-disable-next-line react-hooks/exhaustive-deps`
- `apps/admin/src/pages/OraclePage.tsx:265` — `// eslint-disable-next-line react-hooks/exhaustive-deps`

## Invocation note

Run oxlint from `apps/admin` so it picks up that directory's `.oxlintrc.json`.
Running `npx oxlint@1.96.0 apps/admin/src` from the repo root also exits 0.

## Files modified

None by the lint run — this was a read-only capture. `git status --short` was clean before
this report was added. The only change in this PR is the new report file.
