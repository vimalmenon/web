# apps/vimalmenon — vimalmenon.com

Personal portfolio. Next.js 16 (App Router, `output: 'export'`), React 19, Tailwind 4,
shadcn-style primitives, `motion` for animation, `lucide-react` for icons.

Part of the [`vimalmenon/web`](../../README.md) monorepo. It is **not** a standalone
repo — the source used to live in `vimalmenon/vimalmenon.github.io`, which is now only
the Pages host. (The previous version of this README described Material-UI, Emotion,
React Flow and Jest; none of that is in the app.)

## Run it

From the repo root, not from here — the workspace owns the install:

```bash
npm install
npm run dev:vimalmenon      # http://localhost:3000
npm run build:vimalmenon    # emits apps/vimalmenon/out
npm run eslint -w @repo/vimalmenon
npm run tsc -w @repo/vimalmenon
```

## Where the site's identity lives

`src/site.config.tsx` — brand, navigation, footer columns, social links, canonical
URL, description, and the Person/WebSite JSON-LD graph. The header, footer and layout
chrome come from `@repo/shell`; this app supplies content and the theme controls
(`ThemeContext`, colour themes, `ThemeToggle`).

## Routes

| Route | Source | Notes |
|---|---|---|
| `/` | `src/app/page.tsx` → `views/Home` | hero, experience timeline, education |
| `/release/` | `src/app/release/page.tsx` → `views/Release` | real repositories and real star counts |
| `/blogs/`, `/blogs/<page>/` | `src/app/blogs/[[...page]]/page.tsx` | paginated |
| `/admin/` | `src/app/admin/page.tsx` | `noindex, nofollow`, not in the public nav |
| `/sitemap.xml` | `src/app/sitemap.ts` | generated at build time |

## Deploy

`vimalmenon/web` builds `out/` on every push to `main` and pushes it to the `deploy`
branch of `vimalmenon/vimalmenon.github.io`, which Pages serves at `vimalmenon.com`
with `deploy/` as the Pages source.

`.nojekyll` in `public/` is load-bearing: without it Pages runs the branch through
Jekyll, drops `_next/`, and the site loads with no CSS or JS while still returning 200.

The build workflows inside `vimalmenon/vimalmenon.github.io` are deliberately
**disabled** — the source of truth moved here.

## The CV

`public/vimal-menon.pdf` is generated, not hand-edited:

```bash
./resume/build.sh          # resume/resume.html → public/vimal-menon.pdf
```

Chromium headless, exactly one page, ligatures disabled and no letter-spaced headings
so the text survives ATS extraction.

## Notes

- `next.config.ts` pins `images: { unoptimized: true }`. A static export has no image
  optimiser, so without it `next/image` emits `/_next/image/?url=…` srcsets that 404.
- `src/components/partials/Header`, `src/components/partials/Footer` and the
  `@components` barrels around them are the pre-shell implementations. Nothing renders
  them — `src/layouts/MainLayout` renders `@repo/shell`. Delete when convenient.
- Tailwind's shared base is imported by relative path
  (`../../../../packages/theme/base.css`); Tailwind 4 will not resolve it as a package
  subpath.
