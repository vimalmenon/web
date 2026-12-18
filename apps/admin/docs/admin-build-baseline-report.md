# Admin build baseline report (COM-1925)

Date: 2026-12-18
Repo: `vimalmenon/web` @ `21e45c8`
Command: `npm run build:admin` (root `package.json` → `npm run build -w @repo/admin` → `tsc && vite build`)

## Captured output

```text
$ cd /Users/vimalmenon/code/vimalmenon.com/web-mac3
$ npm run build:admin
> web@1.0.0 build:admin
> npm run build -w @repo/admin
> @repo/admin@2.0.0 prebuild
> node -e "...public/version.json..."
> @repo/admin@2.0.0 build
> tsc && vite build
vite v6.4.6 building for production...
transforming...
✓ 3220 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                       0.95 kB │ gzip:  0.51 kB
dist/assets/index-BhoJTtxu.css       59.17 kB │ gzip: 10.39 kB
dist/assets/index-CcxRqbd9.js       870.87 kB │ gzip: 235.42 kB
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 15.00s

exit code: 0
```

## Failing files and errors

**None.** `npm run build:admin` completed successfully (exit 0): `tsc` emitted no type errors and
Vite built 3,220 modules with no failing source files or line-numbered errors.

Only non-fatal warning:

- Rollup chunk-size warning (`Some chunks are larger than 500 kB after minification`) — maps to the
  generated bundle `dist/assets/index-CcxRqbd9.js` (870.87 kB, gzip 235.42 kB). This is a build
  output chunk, not a source file, and has no source line number; it does not fail the build.

## Invocation note

`apps/admin/package.json` has `build` (`tsc && vite build`) but no `build:admin` script:

```text
$ cd apps/admin && npm run build:admin
npm error Missing script: "build:admin"
exit code: 1
```

The `build:admin` script lives on the repo root (`package.json` line 22) and delegates to the
`@repo/admin` workspace `build`. From `apps/admin` the equivalent is `npm run build`.

## Files modified

None — this is a read-only capture step. The build wrote only gitignored artifacts
(`apps/admin/dist/` and `apps/admin/public/version.json`); `git status --short` is clean.
