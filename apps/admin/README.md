# Admin dashboard

Private Vite 6 + React 19 dashboard for the Hestia API, served at
`admin.completeautomate.com`. It is independent of the two public Next.js sites.

## Local development

Run commands from the repository root; the workspace owns dependency installation:

```bash
npm install
npm run dev:admin
npm run lint -w @repo/admin
npm run tsc:admin
npm run build:admin
```

The dev server serves the Vite app locally. The build type-checks with TypeScript
and writes the production bundle to `apps/admin/dist/`.

## Lint and type-check configuration

Admin uses TypeScript 7 and Oxlint. Shared Oxlint rules live in the repository-root
`.oxlintrc.json`; `apps/admin/.oxlintrc.json` extends it with Admin-specific settings.
Prettier settings are in `apps/admin/.prettierrc.json`.

## Deployment

CI lints, type-checks, and builds Admin. The `Admin image` workflow builds an ARM64
container and publishes it to
`ghcr.io/vimalmenon/web-admin:<commit-sha>`.

The Hestia API key is not included in the bundle or image. At startup, nginx reads
`HESTIA_API_KEY` and `HESTIA_UPSTREAM` and proxies same-origin `/admin-api/` requests
to Hestia.
