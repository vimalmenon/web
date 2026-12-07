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

## Google sign-in with Cognito

Copy `.env.example` to `.env.local` and fill in the Cognito User Pool ID, app
client ID, and domain. These are public SPA settings; never put the Google client
secret in the frontend.

Configure the Cognito app client for the authorization-code flow with PKCE and
the `openid`, `email`, and `profile` scopes. Enable Google as an identity provider.
Allow these exact callback and sign-out URLs in Cognito:

- `http://localhost:5173`
- `https://admin.completeautomate.com`

Set the matching `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`,
and `VITE_COGNITO_DOMAIN` GitHub Actions repository variables for container builds.
The domain value is the Cognito hosted domain without `https://` or a trailing slash.

This frontend gate delays dashboard rendering and Hestia data fetching until a
Cognito session is present. It does **not** make `/admin-api/` validate Cognito
tokens; server-side API authorization is a separate follow-up. Existing ingress
authentication remains unchanged.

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
