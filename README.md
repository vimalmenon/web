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

**`.nojekyll` in each app's `public/` is load-bearing.** Branch-served Pages runs the
content through Jekyll by default, which silently drops `_next/`; the site then returns
200 with no CSS or JS. It is in both apps on purpose.

The build workflows that still live in the site repos are **disabled** — their `main`
branches no longer hold the source. `gh api -X PUT
repos/<owner>/<repo>/actions/workflows/<file>/enable` brings one back for a rollback.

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

## TODO

Two testing gaps. Nothing exercises the built output today, and the toolchain to
close both is already installed and unused.

### 1. Browser test

`playwright@1.65` is already a dependency and there is no `playwright.config.ts` —
no test ever loads the site in a browser. Assert against the **built export**, not
the dev server, because that is what ships:

```bash
npm run build -w @repo/vimalmenon
npx serve apps/vimalmenon/out      # then point Playwright at it
```

Worth asserting, in this order:

- both sites: `/` returns 200 and renders the shell — one `header.shell-header`, one
  `#main-content`, one skip link
- every local `href` on `/` resolves, so the site cannot 404 against itself
- `/version.json` returns JSON whose `commit` matches the pushed `GITHUB_SHA`
- `/robots.txt` does not disallow `/`, and `/sitemap.xml` parses as XML
- no console errors and no failed network requests on load
- `/admin` on vimalmenon carries `noindex` and, once COM-116 lands, redirects

Run it in CI between the build step and the publish step, so a red test blocks a
deploy rather than reporting after it.

### 2. Snapshot test

`jest`, `@testing-library/react` and `@testing-library/jest-dom` are installed,
`jest.config.ts` and `vitest.config.ts` both exist, and `npm test` fails with
**"No tests found"** — there are zero test files in either app.

Cover the shell contract, which is the part both sites depend on:

- `SiteShell` renders header, footer and main for a minimal `SiteConfig` — DOM snapshot
- `buildMetadata()` for a given config — plain-object snapshot; this is the one that
  catches SEO regressions such as a dropped `og:image`
- `siteJsonLd()` for `apps/vimalmenon/src/site.config.tsx`
- one `<head>` metadata snapshot per app

Keep them narrow. A snapshot of a whole page churns on every copy edit and gets
blindly updated, which is worse than no test.

## Docs

| file                                                                 | covers                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------- |
| [`apps/vimalmenon/README.md`](apps/vimalmenon/README.md)             | portfolio routes, deploy target, CV build                |
| [`apps/completeautomate/README.md`](apps/completeautomate/README.md) | routes, video watch pages, tech                          |
| [`packages/shell/README.md`](packages/shell/README.md)               | exported components, props contract, adding a third site |
| [`packages/theme/README.md`](packages/theme/README.md)               | shared CSS tokens and why the import is relative         |

## Notes

- `packages/theme/base.css` is imported by relative path from each app's
  `globals.css` (`../../../../packages/theme/base.css`). Tailwind v4's package
  resolver rejects a subpath import even with a `style` export condition, so the
  relative path is deliberate.
- `apps/vimalmenon/src/components/partials/{Header,Footer}` and
  `apps/completeautomate/src/common/{Header,Footer}` are the pre-shell
  implementations. Nothing renders them — both layouts render `@repo/shell`.
- Both apps pin `images.unoptimized` in `next.config.ts`; without it `next/image`
  emits `/_next/image/?url=…` srcsets that 404 on a static host.
