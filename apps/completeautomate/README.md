# apps/completeautomate — completeautomate.com

AI workflow automation consultancy site. Next.js 16.2 (App Router,
`output: 'export'`), React 19, Tailwind 4, TypeScript, Sora + IBM Plex Mono.

Part of the [`vimalmenon/web`](../../README.md) monorepo. It shares the header, footer,
layout and SEO helpers with vimalmenon.com through `@repo/shell`; its own palette,
logo, information architecture and Google Analytics stay local to this app.

## Run it

From the repo root — the workspace owns the install:

```bash
npm install
npm run dev:completeautomate      # http://localhost:3000
npm run build:completeautomate    # emits apps/completeautomate/out
npm run lint -w @repo/completeautomate
npm run tsc -w @repo/completeautomate
```

## Where the site's identity lives

`src/site.config.tsx` — brand (logo mark + wordmark + tagline), navigation including
the Blogs dropdown, footer columns (Company / Legal), social links, contact address,
canonical URL and description.

## Routes

`/` · `/services/` · `/about/` · `/contact/` · `/blogs/` · `/blogs/<slug>/` ·
`/videos/<slug>/` · `/changelog/` · `/privacy/` · `/terms/` · `/login/` ·
`/auth/callback/` · `/sitemap.xml`

## Deploy

**Preview (`home.completeautomate.com`)** auto-publishes after every green `CI` run on `main`.
[`completeautomate-preview-image.yml`](../../.github/workflows/completeautomate-preview-image.yml)
builds an ARM64 nginx image, pushes it to GHCR with the full commit SHA as its only
tag, and updates `newTag` in `homelab-army/services/completeautomate-preview/kustomization.yaml`.
ArgoCD syncs the change to homelab k3s. To roll back preview, restore an earlier SHA
in `newTag` and commit and push the change in `homelab-army`.

**Production (`completeautomate.com`)** only changes via the on-demand **Release
completeautomate** workflow. It lints, type-checks and builds the selected ref, then
pushes `out/` to the `deploy` branch of `vimalmenon/completeautomate.github.io` for
GitHub Pages. To promote a tested SHA or tag:

```bash
gh workflow run "Release completeautomate" --repo vimalmenon/web -f 'ref=<sha-or-tag>'
curl -s https://completeautomate.com/version.json
```

Omit `-f ref=…` to release `main`. Once Pages has deployed, check the commit in
`version.json` and the page title. To roll back production, run the same command
with an earlier ref or SHA.

Keep `.nojekyll` in `public/`: otherwise Pages runs Jekyll and drops `_next/`. The
Pages repo's old build workflow is disabled; this monorepo is the source of truth.

## Tech

Tailwind 4 · next-themes · Radix Dialog/DropdownMenu · TanStack React Query ·
Recharts · react-markdown + remark-gfm · AWS Amplify · GA4 via `@next/third-parties`

## Video system

Blog entries with a `youtubeId` field get two representations:

- **Blog pages** (`/blogs/<slug>/`) — text-first article with the video above the fold
  and an "Open in video player" link.
- **Video watch pages** (`/videos/<slug>/`) — video-first, no sidebar and no blog
  navigation, built for Google's video indexing.

The watch pages exist to clear two indexing blockers: *video outside the viewport* (the
player is the first element) and *video isn't on a watch page* (`VideoObject` as the
primary schema entity, video dominant, no competing navigation).

Add `youtubeId` and `uploadDate` to an `IBlogEntry` in `src/data/blogs.ts` — both pages
generate via `generateStaticParams`:

```typescript
{
  youtubeId: 'd4j2OTJdO94',                // YouTube video ID (required for the watch page)
  uploadDate: '2026-04-01T00:00:00+08:00',  // ISO date, used in the schema
}
```

| File | Purpose |
|---|---|
| `src/app/videos/[slug]/page.tsx` | video watch page route |
| `src/app/blogs/[slug]/page.tsx` | blog page with embedded video + cross-link |
| `src/app/sitemap.ts` | includes both blog and video routes |
| `src/data/blogs.ts` | `youtubeId` / `uploadDate` fields |
| `docs/stories/video-watch-pages.md` | design rationale |

## Notes

- `next.config.ts` pins `images: { unoptimized: true }` — static export, no optimiser.
- The `prebuild` script writes `public/version.json` from `package.json` on every build.
