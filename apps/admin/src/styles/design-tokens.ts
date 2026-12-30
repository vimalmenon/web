/**
 * Design tokens for the admin UI.
 *
 * These mirror the CSS custom properties defined in index.css so that
 * components can reference them in a type-safe way. Use the token names
 * (not raw values) in Tailwind utility classes and inline styles.
 *
 * Spacing scale (Tailwind default): 1 unit = 0.25rem = 4px.
 * Use space-1..space-12 for consistent rhythm.
 */

export const spacing = {
  'space-1': '0.25rem', // 4px
  'space-2': '0.5rem', // 8px
  'space-3': '0.75rem', // 12px
  'space-4': '1rem', // 16px
  'space-5': '1.25rem', // 20px
  'space-6': '1.5rem', // 24px
  'space-8': '2rem', // 32px
  'space-10': '2.5rem', // 40px
  'space-12': '3rem', // 48px
} as const;

export type SpacingToken = keyof typeof spacing;

/**
 * Explicit AA-contrast text/background token pairs for each badge tone.
 * Values reference existing CSS custom properties (no hard-coded hex).
 * Existing `badge-*` color tokens below remain unchanged for compatibility.
 */
export const badgeToneTokens = {
  'badge-neutral': {
    text: 'var(--badge-neutral)',
    background: 'var(--card)',
  },
  'badge-info': {
    text: 'var(--badge-info)',
    background: 'color-mix(in srgb, var(--accent) 5%, var(--card))',
  },
  'badge-success': {
    text: 'var(--badge-success)',
    background: 'color-mix(in srgb, var(--success) 5%, var(--card))',
  },
  'badge-warning': {
    text: 'var(--badge-warning)',
    background: 'color-mix(in srgb, var(--warning) 5%, var(--card))',
  },
  'badge-danger': {
    text: 'var(--badge-danger)',
    background: 'color-mix(in srgb, var(--danger) 5%, var(--card))',
  },
} as const;

export type BadgeToneToken = keyof typeof badgeToneTokens;

export const colors = {
  background: 'var(--background)',
  foreground: 'var(--foreground)',
  card: 'var(--card)',
  'card-foreground': 'var(--card-foreground)',
  surface: 'var(--card)',
  'surface-muted': 'var(--muted)',
  border: 'var(--border)',
  primary: 'var(--primary)',
  'primary-foreground': 'var(--primary-foreground)',
  'primary-light': 'var(--primary-light)',
  'primary-dark': 'var(--primary-dark)',
  accent: 'var(--accent)',
  'accent-foreground': 'var(--accent-foreground)',
  destructive: 'var(--destructive)',
  'destructive-foreground': 'var(--destructive-foreground)',
  muted: 'var(--muted-foreground)',
  placeholder: 'var(--placeholder)',
  info: 'var(--info)',
  success: 'var(--success)',
  'success-dark': 'var(--success-dark)',
  warning: 'var(--warning)',
  danger: 'var(--danger)',
  'badge-neutral': 'var(--badge-neutral)',
  'badge-info': 'var(--badge-info)',
  'badge-success': 'var(--badge-success)',
  'badge-warning': 'var(--badge-warning)',
  'badge-danger': 'var(--badge-danger)',
  'badge-neutral-text': badgeToneTokens['badge-neutral'].text,
  'badge-neutral-background': badgeToneTokens['badge-neutral'].background,
  'badge-info-text': badgeToneTokens['badge-info'].text,
  'badge-info-background': badgeToneTokens['badge-info'].background,
  'badge-success-text': badgeToneTokens['badge-success'].text,
  'badge-success-background': badgeToneTokens['badge-success'].background,
  'badge-warning-text': badgeToneTokens['badge-warning'].text,
  'badge-warning-background': badgeToneTokens['badge-warning'].background,
  'badge-danger-text': badgeToneTokens['badge-danger'].text,
  'badge-danger-background': badgeToneTokens['badge-danger'].background,
} as const;

export type ColorToken = keyof typeof colors;

/**
 * Breakpoints (Tailwind defaults). Use responsive prefixes:
 * sm: 640px, md: 768px, lg: 1024px, xl: 1280px, 2xl: 1536px
 */
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

/**
 * Touch target minimum size per WCAG 2.5.5 (44x44px).
 */
export const touchTarget = {
  minSize: '2.75rem', // 44px
  minSizePx: 44,
} as const;

/**
 * Focus ring utility class for keyboard focus indicators.
 */
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
