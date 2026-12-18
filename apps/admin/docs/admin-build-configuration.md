# Admin build configuration (COM-1937)

## Build scripts

From the repository root, `npm run build:admin` delegates to the `@repo/admin`
workspace. The root `package.json` defines:

```text
"build:admin": "npm run build -w @repo/admin"
```

In `apps/admin/package.json`, npm runs `prebuild` first to write
`public/version.json`, then runs `"build": "tsc && vite build"`.
From `apps/admin`, use `npm run build`; `npm run build:admin` fails with
`Missing script` because that workspace does not define it.

The Docker image uses `npm run build --workspace @repo/admin`, which runs the
same `prebuild` and `build` scripts. See the
[admin build baseline report](./admin-build-baseline-report.md) (COM-1925) for
the previous build output.

## Vite base path

`apps/admin/vite.config.ts` registers `react()` and `tailwindcss()` and sets
`build.outDir` to `'dist'`. It does not set `base`, so Vite uses its default
`base: '/'` and generated asset URLs start with `/assets/`. The Docker image
copies `dist` to `/usr/share/nginx/html`, which nginx serves at the site root.
No environment variable controls the base path.

## Build-time environment variables

Production sign-in requires all three Cognito values. The build can run without
them, but Cognito remains unconfigured if any value is missing or blank.

| Variable                           | Purpose                  |
| ---------------------------------- | ------------------------ |
| `VITE_COGNITO_USER_POOL_ID`        | Cognito user pool ID     |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Public SPA app client ID |
| `VITE_COGNITO_DOMAIN`              | Cognito sign-in domain   |

These values are public SPA metadata, not secrets. Use a public Cognito app
client with no client secret. For local development, use `apps/admin/.env.local`
with the keys from `apps/admin/.env.example`. In CI, the admin image workflow
passes GitHub Actions repository variables as Docker build arguments.

`VITE_USE_MOCK_API` is optional and intended only for local/mock builds.
`apiMode.ts` enables mock handlers only when it equals the string `'true'`.
The root `npm run build:admin:mock` helper runs
`VITE_USE_MOCK_API=true npm run build -w @repo/admin`. Leave the flag unset
for production `build:admin`.

## API base URLs

No admin code reads `VITE_API_BASE_URL`. `API_BASE` and `SOPHIA_BASE` are
compile-time constants in `apps/admin/src/lib/helios.ts`, both set to
`https://hestia.completeautomate.com`. Although their comments describe
same-origin nginx proxying, the URLs are absolute HTTPS URLs and the
image's nginx configuration does not proxy them. Changing either base
requires a source edit and rebuild, not an environment variable.

## Source references

Paths below are relative to the repository root.

| What was verified                                | Source (lines)                                                             |
| ------------------------------------------------ | -------------------------------------------------------------------------- |
| Root build and mock helper                       | `package.json:22–23`                                                       |
| Workspace build lifecycle                        | `apps/admin/package.json:8–9`                                              |
| Vite plugins, output directory, and default base | `apps/admin/vite.config.ts:5–10`                                           |
| Image build and site-root hosting                | `apps/admin/Dockerfile:20–30`, `apps/admin/nginx.conf.template:1–7, 36–50` |
| Cognito values and public-client requirement     | `apps/admin/src/auth/cognito.ts:4–10`, `apps/admin/.env.example:3–9`       |
| CI build argument wiring                         | `.github/workflows/admin-image.yml:52–55`, `apps/admin/Dockerfile:20–22`   |
| Mock flag and fixed API bases                    | `apps/admin/src/lib/apiMode.ts:1`, `apps/admin/src/lib/helios.ts:4–17`     |
