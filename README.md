# web

One source repo for two sites. The shell — header, footer, navigation, theme
plumbing and SEO/JSON-LD helpers — lives in `packages/shell` and is rendered by
both apps. A change to the shell ships to both sites on the next merge.

```
apps/vimalmenon         vimalmenon.com       Next.js static export → GitHub Pages
apps/completeautomate   completeautomate.com Next.js static export → GitHub Pages
packages/shell          header, footer, layout, nav types, SEO + JSON-LD
packages/theme          shared Tailwind base both apps @import
```

## Why the deploy looks the way it does

A GitHub repository can serve **one** custom domain, and both sites already have
one. So this repo cannot be the Pages host for both — and `deploy-pages` only
publishes the Pages site that belongs to the repo running the workflow.

The compromise: this repo builds both apps and pushes each `out/` to a `deploy`
branch on the site's own repo. Each site repo carries a ~20-line workflow that
hands that branch to `actions/deploy-pages`. Deployment is authenticated with a
**per-repo SSH deploy key** (write access to exactly one repo), not a PAT, and no
token is stored anywhere but the repo secrets below.

```
this repo ──build──▶ apps/x/out ──push (deploy key)──▶ site repo:deploy ──▶ actions/deploy-pages
```

Secrets required here: `VIMALMENON_DEPLOY_KEY`, `COMPLETEAAUTOMATE_DEPLOY_KEY`
(the private halves; the public halves are registered as write deploy keys on the
respective site repos).

## Working on it

```
npm install
npm run dev:vimalmenon
npm run dev:completeautomate
npm run build          # both apps
npm run lint           # eslint, both apps
npm run tsc            # tsc, both apps
```

Per-app site identity (brand, nav, footer, canonical URL, JSON-LD person) lives
in `apps/<app>/src/site.config.tsx`. That is the only file a new site needs to
change to pick up the shell.

## Notes

- `packages/theme/base.css` is imported by relative path from each app's
  `globals.css` (`../../../../packages/theme/base.css`). Tailwind v4's package
  resolver rejects a subpath import even with a `style` export condition, so the
  relative path is deliberate.
- `apps/*/src/components/partials/Header`, `Footer` and `common/Header`,
  `common/Footer` are the pre-shell implementations, kept only until their last
  importer is gone. Nothing renders them.
- Both apps pin `images.unoptimized` in `next.config.ts`; without it `next/image`
  emits `/_next/image/?url=…` srcsets that 404 on a static host.
