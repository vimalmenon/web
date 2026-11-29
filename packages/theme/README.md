# @repo/theme

The small amount of CSS that has to be identical for `@repo/shell` to look right in more
than one app. Palettes are **not** shared — each site keeps its own.

`base.css` provides:

- `@theme inline` aliases so shell components can use `text-muted-foreground`,
  `bg-card` and `ring-ring` on a site that only defines `--muted` / `--surface` /
  `--primary`: `--color-muted-foreground: rgb(var(--muted-foreground, var(--muted)))`
  and friends.
- `.shell-header`, a CSS keyframe slide-in with `prefers-reduced-motion` handled.
- `.shell-skip-link`, the keyboard skip-to-content link, visible only on focus.

## Importing it

```css
/* apps/<app>/src/app/globals.css */
@import 'tailwindcss';
@import '../../../../packages/theme/base.css';
```

The relative path is deliberate. Tailwind 4 resolves CSS imports through package
`exports` and rejects `@import '@repo/theme/base.css'` with
`"./base.css" is not exported under the condition "style"`, even when that condition is
declared. Do not "tidy" this into a package import without testing a real build.

The package still declares `style` conditions in `exports`, for tooling that reads them.
