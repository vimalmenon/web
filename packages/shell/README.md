# @repo/shell

The chrome both sites share. It renders markup and nothing else: no data, no fetch, no
route awareness beyond the active-link check.

## Exports

```ts
SiteShell      // skip link + header + optional beforeMain + <main id="main-content"> + footer
SiteHeader     // sticky header: brand, nav, mobile disclosure menu, themeSlot
SiteFooter     // brand + contact, footer columns, social links, copyright
Logo           // brand mark, or your own node via brand.logo

buildMetadata(site, options)   // title/description/canonical/OG/Twitter/robots for a page
siteJsonLd(site)               // Person + WebSite graph, cross-linked by @id
JsonLd({data})                 // the <script type="application/ld+json"> wrapper

// types: NavItem, NavLink, Brand, SocialLink, FooterColumn,
//        SiteHeaderProps, SiteFooterProps, SiteShellProps, SiteConfig
```

## Contract

- **Theme ownership stays with the app.** There is no theme context here; pass your own
  control as `themeSlot` and it is rendered in the header (desktop + mobile) and in the
  footer. vimalmenon.com passes its colour-theme dropdown, completeautomate.com passes
  its `next-themes` toggle.
- **Colours come from CSS variables the app defines** — `--background`, `--foreground`,
  `--primary`, `--primary-foreground`, `--border`, `--muted-foreground`. `@repo/theme`
  supplies `--muted-foreground`/`--card`/`--ring` fallbacks so the same classes work on
  a site that only defines the smaller set.
- **No animation runtime.** The header slides in with a CSS keyframe in
  `@repo/theme/base.css` (`prefers-reduced-motion` respected), so neither app ships
  `motion` for chrome.
- `SiteHeader` is a client component (`usePathname` for active state); everything else
  renders on the server.

## Consuming it

```tsx
import { SiteShell, buildMetadata, siteJsonLd } from '@repo/shell';
import { footerProps, headerProps, site } from '../site.config';

<SiteShell footer={footerProps} header={{ ...headerProps, themeSlot: <MyThemeToggle /> }}>
  {children}
</SiteShell>
```

Both apps set `transpilePackages: ['@repo/shell']` — the package ships TypeScript
source, not a build artifact. Keep component files `.tsx`; a JSX export in a `.ts` file
breaks the Turbopack build.

## Adding a third site

Copy an app's `site.config.tsx` and point it at this shell. For automatic Pages
publishing, add a matrix entry in `.github/workflows/deploy.yml` and a write deploy key
for the Pages repo. For a container preview, use a dedicated image workflow and a
homelab service.
