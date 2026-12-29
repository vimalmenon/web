# Coverage config lint and type check verification (COM-260)

Verified the admin app and the coverage-related script changes on `main` after
COM-212, COM-213, and COM-214 (`e632eca`). All commands below were run from the
repository root (`vimalmenon/web`) unless noted.

## Changed files under review

Coverage config/script changes from the merged stories:

- `scripts/vitest-include.mjs`
- `scripts/vitest-include.test.mjs`
- `scripts/gate-changed.mjs`
- `scripts/gate-changed.test.mjs`
- `scripts/coverage-changed.mjs`
- `scripts/coverage-changed.test.mjs`
- `package.json`

## oxlint

```sh
npx oxlint@1.96.0 scripts/vitest-include.mjs scripts/vitest-include.test.mjs \
  scripts/gate-changed.mjs scripts/gate-changed.test.mjs \
  scripts/coverage-changed.mjs scripts/coverage-changed.test.mjs
```

Result: **exit 0, 0 errors**. Two non-blocking warnings remain in the changed
scripts (pre-existing from COM-212):

- `scripts/vitest-include.mjs:123:13` — `sort(destructuring-properties)`
- `scripts/vitest-include.test.mjs:85:11` — `sort(destructuring-properties)`

Admin app lint (`npm run lint -w @repo/admin`, `oxlint --max-warnings 5 src`):
**exit 0, 0 errors**, 1 warning on a pre-existing file:

- `src/components/ui/index.tsx:19:1` — `sort(exports)`

## prettier

```sh
npx prettier --check scripts/vitest-include.mjs scripts/vitest-include.test.mjs \
  scripts/gate-changed.mjs scripts/gate-changed.test.mjs \
  scripts/coverage-changed.mjs scripts/coverage-changed.test.mjs package.json
```

Result: **exit 0** — all matched files use Prettier code style.

Admin app format check (`npm run format:check -w @repo/admin`,
`prettier --check "src/**/*.{ts,tsx,css}"`): **exit 0** — all matched files use
Prettier code style.

## TypeScript

```sh
npx tsc -p apps/admin/tsconfig.json --noEmit
npm run tsc -w @repo/admin   # tsc --noEmit in apps/admin
```

Result: **exit 0**, no diagnostics.

## Responsive lint

```sh
node scripts/responsive-lint.mjs
```

Result: **exit 0** — `Responsive lint: 0 violation(s)`.

## Acceptance criteria

- oxlint reports zero errors on the changed files — **met** (exit 0; two
  pre-existing sort warnings, no errors)
- prettier --check passes on the changed files — **met** (exit 0)
- tsc --noEmit passes for the admin app — **met** (exit 0, no diagnostics)
- node scripts/responsive-lint.mjs reports zero whitespace violations — **met**
  (`0 violation(s)`)
