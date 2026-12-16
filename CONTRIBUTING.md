# Contributing

Thanks for your interest in contributing. This monorepo builds two sites —
`vimalmenon.com` and `completeautomate.com` — from one shared shell.

## Structure

- `packages/shell` — `SiteShell`, `SiteHeader`, `SiteFooter`, nav model, SEO
  metadata builder, and JSON-LD graph.
- `packages/theme` — shared Tailwind 4 base (palette stays per-site).
- `apps/vimalmenon` — portfolio site; `src/site.config.tsx` holds brand, nav,
  canonical URL, and the Person/WebSite graph.
- `apps/completeautomate` — marketing site; owns its logo, palette, IA, GA4.

## The one rule

**If a header or footer change has to be made twice, the shared-shell split has
failed.** A third site should be a `site.config.tsx` plus a deploy key and a
matrix entry — never a third copy of the chrome.

## Setup

```bash
npm install
npm run lint
npm run build        # builds both public apps
```

## Conventions

- Component files in `packages/` must be `.tsx` (exporting JSX from a `.ts`
  file breaks the Turbopack build).
- The shared Tailwind base is imported by relative path on purpose (Tailwind 4
  rejects a package-subpath CSS import).
- `.nojekyll` in each app's `public/` is load-bearing: branch-served Pages runs
  Jekyll and silently drops `_next/`. Do not remove it.

## Before you open a PR

- Run `npm run build` and make sure both apps still build.
- Run the CI workflow locally if you can.
- Describe what changed and why in the PR body.
- For admin UI PRs, fill in `## UI component reuse` from the
  [PR template](.github/PULL_REQUEST_TEMPLATE.md) and follow the
  [UI component reuse checklist](apps/admin/docs/ui-component-reuse-checklist.md).

## License

MIT — see `LICENSE`.
