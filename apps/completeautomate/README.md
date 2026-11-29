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
npm run eslint -w @repo/completeautomate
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

`vimalmenon/web` builds `out/` on every push to `main` and pushes it to the `deploy`
branch of `vimalmenon/completeautomate.github.io`, which Pages serves at
`completeautomate.com`. `.nojekyll` in `public/` is required — without it Pages runs
Jekyll and drops `_next/`.

The build workflow inside `vimalmenon/completeautomate.github.io` is disabled; the
source of truth is the monorepo.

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
- `src/common/Header` and `src/common/Footer` are the pre-shell implementations and are
  no longer rendered (`app/layout.tsx` renders `@repo/shell`). Delete when convenient.
- The `prebuild` script writes `public/version.json` from `package.json` on every build.
