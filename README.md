# web

One source monorepo for three applications: two public Next.js sites and a
privately served admin dashboard. The shell — header, footer, navigation, theme
plumbing and SEO/JSON-LD helpers — lives in `packages/shell` and is shared by
both public apps.

```
apps/vimalmenon         vimalmenon.com       Next.js static export → GitHub Pages
apps/completeautomate   completeautomate.com Next.js static export → GitHub Pages
apps/admin              admin.completeautomate.com Vite SPA → ARM64 container
packages/shell          header, footer, layout, nav types, SEO + JSON-LD
packages/theme          shared Tailwind base both apps @import
```

## Toolchain

Use Node.js 22 or newer. All three apps use TypeScript 7 and Oxlint. The root
`.oxlintrc.json` contains the shared rules; each app's `.oxlintrc.json` extends
it for any app-specific settings.

## Why the deploy looks the way it does

A GitHub repository can serve **one** custom domain, and both sites already have one.
`actions/deploy-pages` also only publishes the Pages site belonging to the repo running
the workflow. So this repo cannot be the Pages host for both.

Each site repo points Pages at its own `deploy` branch (`build_type: legacy`,
`source: deploy/`). This repo builds both apps and force-pushes each `out/` there,
authenticated with a **per-repo SSH deploy key** — write access to exactly one repo,
no PAT, nothing broad stored anywhere.

```
this repo ──build──▶ apps/x/out ──push (deploy key)──▶ site repo:deploy ──▶ Pages
```

| site                 | source app              | Pages host (serves its `deploy` branch) |
| -------------------- | ----------------------- | --------------------------------------- |
| vimalmenon.com       | `apps/vimalmenon`       | `vimalmenon/vimalmenon.github.io`       |
| completeautomate.com | `apps/completeautomate` | `vimalmenon/completeautomate.github.io` |

Secrets required here: `VIMALMENON_DEPLOY_KEY`, `COMPLETEAAUTOMATE_DEPLOY_KEY` — the
private halves of the write deploy keys registered on those two repos.

**Publishing only happens after CI passes.** Deploy triggers on the `CI` workflow
completing, and its job condition requires `workflow_run.conclusion == 'success'`, so a
red build leaves the last good deploy serving. Before this, both workflows listened to
`push` and raced — on four commits the CI run failed while the deploy published anyway.
`workflow_dispatch` still bypasses the gate on purpose, so a manual re-publish needs no
new commit.

**`.nojekyll` in each app's `public/` is load-bearing.** Branch-served Pages runs the
content through Jekyll by default, which silently drops `_next/`; the site then returns
200 with no CSS or JS. It is in both apps on purpose.

The build workflows that still live in the site repos are **disabled** — their `main`
branches no longer hold the source. `gh api -X PUT
repos/<owner>/<repo>/actions/workflows/<file>/enable` brings one back for a rollback.

## Working on it

```bash
npm install
npm run dev:vimalmenon
npm run dev:completeautomate
npm run dev:admin
npm run build          # both public static apps
npm run lint           # Oxlint, shared by all three apps
npm run tsc            # tsc, both public apps
npm run build:admin
npm run tsc:admin
```

Per-app site identity (brand, nav, footer, canonical URL, JSON-LD person) lives
in `apps/<app>/src/site.config.tsx`. That is the only file a new site needs to
change to pick up the shell.

## Admin dashboard

`apps/admin` is a Vite 6 + React 19 single-page application backed by the Hestia
API. It is a separate workspace from the static Next.js exports:

- `npm run dev:admin` starts the Vite development server.
- `npm run lint -w @repo/admin` runs Oxlint for Admin.
- `npm run build:admin` type-checks and writes the production bundle to
  `apps/admin/dist/`.
- `npm run tsc:admin` runs the TypeScript check without building.

See [apps/admin/README.md](./apps/admin/README.md) for mock/demo mode, the PWA
offline shell, and the UI component-reuse checklist.

The dashboard image is built for ARM64 and published to GHCR at
`ghcr.io/vimalmenon/web-admin:<commit-sha>`. nginx serves only the static
bundle (PWA caching plus an SPA fallback) and does no backend proxying: the app
calls the Hestia API directly at `https://hestia.completeautomate.com`
(CORS-enabled server-side) and authenticates with Cognito. The only build-time
configuration is the public `VITE_COGNITO_*` SPA metadata (user pool ID, public
app client ID, sign-in domain) passed as Docker build args — no secret is baked
into the image.

The CI workflow lints, type-checks, and builds the admin app on every relevant change.
The `Admin image` workflow builds and publishes a new image when files under
`apps/admin`, the lockfile or package manifest, or the image workflow change.

## Visual regression tests

Playwright captures full-page screenshots of both built homepages plus the
vimalmenon contact page and compares them with the committed baselines in
`tests/visual/homepage.spec.ts-snapshots/`.

**A baseline is only valid on the machine that produced it.** CI runs these on
`ubuntu-latest`, and the committed `-linux` baselines were generated on that same
image by the `Visual baselines` workflow. An arm64 laptop renders the same page about
1000 pixels differently, and the original macOS baseline differed by about 5500 pixels
on the runner — which is why the job no longer runs on macOS. A local failure on a
different architecture is rendering noise, not a regression.

The comparison allows 200 pixels (`maxDiffPixels`, absolute — a ratio is meaningless
on a full-page screenshot). A renamed nav item moves about 800 pixels, so real edits
still fail.

```bash
npx playwright install chromium # First run only
npm run test:visual          # Build both sites, then compare screenshots
npm run test:visual:update   # Build both sites and intentionally update baselines
```

After an intentional visual change, regenerate the baselines **on the runner** and
commit the artifact — updating them locally on a different architecture will just move
the failure into CI:

```bash
gh workflow run "Visual baselines" --repo vimalmenon/web
gh run download <run-id> --repo vimalmenon/web -n visual-baselines -D /tmp/baselines
cp /tmp/baselines/*-linux.png tests/visual/homepage.spec.ts-snapshots/
```

Review screenshot changes before committing updated baselines. The normal test
command fails when a screenshot differs; the update command is only for intentional
visual changes.

## Docs

| file                                                                 | covers                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| [`apps/vimalmenon/README.md`](apps/vimalmenon/README.md)             | portfolio routes, deploy target, CV build                |
| [`apps/completeautomate/README.md`](apps/completeautomate/README.md) | routes, video watch pages, tech                          |
| [`apps/admin/README.md`](apps/admin/README.md)                       | demo/mock mode, offline service worker, UI component reuse |
| [`packages/shell/README.md`](packages/shell/README.md)               | exported components, props contract, adding a third site |
| [`packages/theme/README.md`](packages/theme/README.md)               | shared CSS tokens and why the import is relative         |

## Notes

- `packages/theme/base.css` is imported by relative path from each app's
  `globals.css` (`../../../../packages/theme/base.css`). Tailwind v4's package
  resolver rejects a subpath import even with a `style` export condition, so the
  relative path is deliberate.
- Both apps pin `images.unoptimized` in `next.config.ts`; without it `next/image`
  emits `/_next/image/?url=…` srcsets that 404 on a static host.
