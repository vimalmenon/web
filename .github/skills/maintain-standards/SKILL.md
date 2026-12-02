---
name: maintain-standards
description: Maintain consistent shared UI patterns across the site's apps without erasing app-specific content or branding. Use when changing shared layouts, components, or visual conventions.
---

# Maintain shared UI standards

- Prefer the shared shell and components for UI that should behave consistently across apps.
- Keep shared structure and layout consistent while preserving app-specific copy, links, branding, and theme configuration.
- Keep shared footers on a responsive one-, two-, and four-column layout at the default, `md`, and `lg` breakpoints, with the brand section spanning two columns from `md` onward.
- Use styling utilities supported by the project's build pipeline. For layout changes, verify the generated result rather than relying on a class name alone.
- For shared visual changes, build and run the visual regression tests for each affected app. Update only the relevant screenshot baselines, using the platform configured for CI.
- Follow the formatting and component patterns already used in the touched files.
