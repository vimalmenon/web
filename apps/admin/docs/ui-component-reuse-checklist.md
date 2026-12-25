# Admin UI component reuse checklist

This mandatory checklist codifies `gl-reusability` and
`mobile-responsive-standards` for every new-UI story and every admin UI PR.

## Before proposing any new component

1. Check the [shared `ui/*` barrel](../src/components/ui/index.tsx)
   (`apps/admin/src/components/ui/index.tsx`) for components that cover the need.
2. Prefer composing or extending an existing `ui/*` component to creating a
   parallel one. Name the shared components you will reuse and any new component
   you propose.
3. If reuse is infeasible, document the rationale **in both the story and PR**:
   name the existing components considered, explain the specific gap (missing
   prop, different interaction, or composition concern), and say what the new
   component adds and how it stays consistent with shared UI.

## Shared component catalog

| Export                         | When to reuse or extend it                                                                                                                                                                                                                                                                                                                        | Evidence                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `StoryRow`                     | Render a story with identifier, title, optional metadata, and `left`/`right` slots; use the slots for view-specific controls before creating another row.                                                                                                                                                                                         | [StoryRow.test.tsx](../src/components/ui/StoryRow.test.tsx)                                                                            |
| `PONav`                        | Use for Product Owner plan pages only. Takes no props.                                                                                                                                                                                                                                                                                            | [PONav.test.tsx](../src/components/ui/PONav.test.tsx)                                                                                  |
| `StoriesNav`                   | Use for Stories pages: Backlog, Create Story, QA Review, Epics, Readiness, and story details. Takes no props.                                                                                                                                                                                                                                     | [StoriesNav.test.tsx](../src/components/ui/StoriesNav.test.tsx)                                                                        |
| `Breadcrumb`                   | Render route ancestry from navigation `items` instead of building page-specific breadcrumbs.                                                                                                                                                                                                                                                      | [Breadcrumb.test.tsx](../src/components/ui/Breadcrumb.test.tsx)                                                                        |
| `KpiStrip`                     | Summarize metrics with `items` containing labels, values, and optional detail, tone, or destination.                                                                                                                                                                                                                                              | [KpiStrip.test.tsx](../src/components/ui/KpiStrip.test.tsx)                                                                            |
| `RelatedLinks`                 | Show related destinations from `links` with `to`, `label`, and optional icon.                                                                                                                                                                                                                                                                     | [RelatedLinks.test.tsx](../src/components/ui/RelatedLinks.test.tsx)                                                                    |
| `StorySpecs`                   | Display or edit story criteria, test notes, prompt, blockers, and evidence; use `readOnly` for display and `onChange`/`onSave` for editing.                                                                                                                                                                                                       | [StorySpecs.test.tsx](../src/components/ui/StorySpecs.test.tsx)                                                                        |
| `TabLinks`                     | Navigate between routes via tab-shaped links (`options` with `to`); use the shared mobile grid or scrolling options as needed.                                                                                                                                                                                                                    | [Tabs.test.tsx](../src/components/ui/Tabs.test.tsx)                                                                                    |
| `Tabs`                         | Switch content in place with a controlled `value`, `onValueChange`, and shared keyboard and mobile behavior.                                                                                                                                                                                                                                      | [Tabs.test.tsx](../src/components/ui/Tabs.test.tsx)                                                                                    |
| `Textarea`                     | Use for controlled multiline input (`value`/`onChange`); built on the shadcn/ui `TextareaPrimitive` (`data-slot="textarea"`, `cn` class merging) while preserving the legacy string `onChange(value)` API and built-in clear button. Use `TextareaPrimitive` directly if you need native `onChange(event)`.                                       | [FormControls.test.tsx](../src/components/ui/FormControls.test.tsx)                                                                    |
| `Badge`                        | Show compact status or category labels with `tone` and `size` (plus shadcn-style `variant` aliases `default`/`secondary`/`destructive`/`outline`); built on shadcn/ui cva variants (`data-slot="badge"`, `cn` class merging) while preserving existing tone classes and the legacy `wrap` behaviour. Use text as well as color to convey meaning. | [Badge.test.tsx](../src/components/ui/Badge.test.tsx)                                                                                  |
| `Button`                       | Use for actions or form submits; choose the appropriate `variant` and `size` and provide an accessible name.                                                                                                                                                                                                                                      |                                                                                                                                        |
| `Card`                         | Group content on a shared surface; use `as` for a semantic `li`, `section`, or `article` instead of creating another wrapper.                                                                                                                                                                                                                     |                                                                                                                                        |
| `AdminPageShell` (`PageShell`) | Use for admin pages. Composes `PageHeader`, `RelatedLinks`, and an optional breadcrumb slot.                                                                                                                                                                                                                                                      | [AdminPageShell.test.tsx](../src/components/ui/AdminPageShell.test.tsx)                                                                |
| `PageHeader`                   | Show a page `title` with optional `description` and `actions` that wrap on narrow screens.                                                                                                                                                                                                                                                        | [PageHeader.test.tsx](../src/components/ui/PageHeader.test.tsx)                                                                        |
| `ErrorNote`                    | Announce a failure with explanatory text and optional `onRetry`; reuse instead of designing another error panel.                                                                                                                                                                                                                                  | [ErrorNote.test.tsx](../src/components/ui/ErrorNote.test.tsx)                                                                          |
| `EmptyNote`                    | Explain a missing or empty result with `children`; pair with distinct loading and error states.                                                                                                                                                                                                                                                   |                                                                                                                                        |
| `Skeleton`                     | Show loading placeholders; set `rows` to fit the content.                                                                                                                                                                                                                                                                                         |                                                                                                                                        |
| `ClearableInput`               | Use for controlled single-line filters or search with built-in clearing and accessible labeling.                                                                                                                                                                                                                                                  | [FormControls.test.tsx](../src/components/ui/FormControls.test.tsx)                                                                    |
| `DateInput`                    | Use as a compatibility wrapper around shadcn `DatePicker` (Popover + Calendar via `react-day-picker`). The value and `min`/`max` constraints use ISO `YYYY-MM-DD`; native-style `onChange(event)` still sends the ISO date in `event.target.value`, so existing call sites stay unchanged. No native `<input type="date">` is rendered.           | [date-picker.test.tsx](../src/components/ui/date-picker.test.tsx), [FormControls.test.tsx](../src/components/ui/FormControls.test.tsx) |
| `Select`                       | Use for controlled single-choice dropdowns with string or `{ value, label }` options. The wrapper composes shadcn Radix Select (`select.tsx`), which supplies keyboard behavior and ARIA semantics.                                                                                                                                               | [select.test.tsx](../src/components/ui/select.test.tsx), [FormControls.test.tsx](../src/components/ui/FormControls.test.tsx)           |

New admin pages must use `AdminPageShell` (or `PageShell`) and pass
`relatedLinks`, using `[]` when there are no related destinations. `AppShell`
already supplies route breadcrumbs, so leave the breadcrumb slot empty unless
the page needs its own. Run `node scripts/page-shell-lint.mjs` to check the
contract; remove legacy allowlist entries as pages migrate.

The story context refers to `SuggestionTextarea`, which is not currently exported.
Use or extend `Textarea` for multiline suggestion or description input rather than
creating a parallel component.

## shadcn/ui primitives (admin default)

These are the default for admin controls. New controls **must compose the
shared primitives rather than hand-rolling markup** for the same interactions.
The implementations live in `apps/admin/src/components/ui/`:

- **`Select`** — [`select.tsx`](../src/components/ui/select.tsx) (Radix Select)
  replaces native `<select>` wrappers. It exports `Select`, `SelectTrigger`,
  `SelectContent`, `SelectItem`, `SelectValue`, and other building blocks; the
  barrel exposes the controlled admin `Select` wrapper.
- **`DatePicker` + `Calendar`** —
  [`date-picker.tsx`](../src/components/ui/date-picker.tsx) and
  [`calendar.tsx`](../src/components/ui/calendar.tsx) (`react-day-picker`) use
  the internal [`popover.tsx`](../src/components/ui/popover.tsx) (Radix Popover)
  to replace native `type="date"` inputs. `DateInput` is the compatibility wrapper.
- **`Dialog` family** — [`dialog.tsx`](../src/components/ui/dialog.tsx) (Radix
  Dialog) replaces hand-rolled modals and fixed overlays. Use `Dialog`,
  `DialogTrigger`, `DialogPortal`, `DialogOverlay`, `DialogClose`,
  `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, and
  `DialogDescription`.
- **`DropdownMenu` family** —
  [`dropdown-menu.tsx`](../src/components/ui/dropdown-menu.tsx) (Radix DropdownMenu)
  replaces hand-rolled action and profile menus. Use `DropdownMenu`,
  `DropdownMenuTrigger`, `DropdownMenuPortal`, `DropdownMenuContent`,
  `DropdownMenuGroup`, `DropdownMenuLabel`, `DropdownMenuItem`, and
  `DropdownMenuSeparator`.
- **`Badge`** — [`Badge.tsx`](../src/components/ui/Badge.tsx) implements the
  shadcn/ui Badge pattern with `class-variance-authority` (`badgeVariants`),
  `cn` class merging, `data-slot="badge"` and native span props. The legacy
  admin props (`tone`, `size`, `wrap`, `className`, `children`) remain fully
  supported; `variant` (`default`, `secondary`, `destructive`, `outline`) maps
  onto the same tone tokens for callers following shadcn docs.
- **`Tooltip` family** — [`tooltip.tsx`](../src/components/ui/tooltip.tsx)
  (Radix Tooltip) replaces `title`-attribute hints. Use `Tooltip`,
  `TooltipTrigger`, `TooltipContent`, and `TooltipProvider`. `Tooltip` wraps
  its own provider so standalone page tests work.
- **`Textarea`** — [`Textarea.tsx`](../src/components/ui/Textarea.tsx) exposes
  the shadcn/ui-style `TextareaPrimitive` (`data-slot="textarea"`, `cn` class
  merging, native textarea props) and the backwards-compatible `Textarea`
  wrapper (string `onChange(value)`, default `rows={3}`, built-in clear button).
  Prefer `Textarea` for admin form fields; use `TextareaPrimitive` when native
  `onChange(event)` semantics are needed.
- **`Command`** — **not adopted yet**. `cmdk` is pinned but has no call site;
  do not add dead code. When a command palette, combobox, or search picker is
  needed, build `apps/admin/src/components/ui/command.tsx` and export it
  through the barrel instead of hand-rolling it.

**Imports.** Pages and components outside `components/ui/` must import shared
UI only from `@/components/ui` or its relative barrel equivalent in the current
alias-free admin config (`../components/ui` from pages, `./ui` from sibling
components). Never import `@radix-ui/*` directly or deep-import shadcn internals
such as `components/ui/dialog`, `./ui/dialog`, or `@/components/ui/dialog`.
Only files inside `components/ui/` may import Radix directly or import sibling
UI implementation files. Every primitive must be exported through the barrel,
directly or through its public wrapper; implementation parts such as Popover
stay internal. `apps/admin/src/components/ui/index.tsx` is the single public surface.

```tsx
import { Dialog } from '../components/ui'; // Allowed: page import in the current config
// Forbidden: import { Dialog } from '../components/ui/dialog';
// Forbidden: import { Root } from '@radix-ui/react-dialog';
```

**Pinning and tokens.** Keep every shadcn runtime primitive dependency
exact-pinned in `apps/admin/package.json` with the root `package-lock.json`
in sync: no `^`, no `~`, and no latest or unpinned versions. Current pins:
`@radix-ui/react-select` `2.5.1`, `@radix-ui/react-popover` `1.4.1`,
`@radix-ui/react-dialog` `1.3.6`, `@radix-ui/react-tooltip` `1.5.1`,
`@radix-ui/react-dropdown-menu` `2.3.1`, `cmdk` `1.1.1`,
`react-day-picker` `9.14.0`, `clsx` `2.1.1`, `tailwind-merge` `3.7.3`,
and `class-variance-authority` `0.7.1`. Add new dependencies at an exact
version (never `latest`), update the lockfile, and map shadcn tokens onto
the existing admin palette; do not introduce shadcn zinc or default palettes.

**Overlays.** Keep Radix overlays portaled to `document.body`. Constrain
content to fit a 375px viewport without horizontal scroll (use
`w-full max-w-[calc(100vw-2rem)]`; no fixed pixel widths such as `w-[320px]`
or other `w-[<digits>px]` classes). `responsive-lint` must report 0 violations.
Interactive targets must be at least 44px in both dimensions (use
`h-11 w-11 min-h-11 min-w-11` as appropriate). Keep focus-visible rings visible
and meet WCAG AA contrast in both light and dark themes. Escape must close the
overlay and focus must return to the trigger. Keep ARIA roles, labels, and
accessible names correct: Radix supplies dialog, menu, and tooltip semantics,
and modal `Dialog` traps focus.

**Mobile overlays.** `Dialog`, `DropdownMenu`, and `Command` must use a bottom
sheet or full-width panel on mobile with `inset-x-0 bottom-0 sm:inset-auto`.
`Command`'s combobox list must scroll internally with
`max-h-[60vh] overflow-y-auto`. Overlays must remain portaled, keyboard
accessible, dismissible with Escape, and correctly labeled for assistive technology.

**DatePicker states.** Selected and today states must not rely on colour alone.
Pair `aria-selected` (selected day) and `aria-current="date"` (today) with a
visible ring or bold typography, and keep the keyboard focus ring visible.
Verify both states and their non-colour cues in specs.

**Fresh-grep guard.** Raw `<select>` and `<input type="date">` (including
`type="date"`) must not appear in admin source outside shadcn-backed primitives.
Run this check from the repo root before review; the current result is zero
matches. Do not add hand-rolled select or date controls; use `Select`,
`DatePicker`, or `DateInput`.

```sh
git grep -nE '<select[ >]|type="date"' -- 'apps/admin/src/**/*.tsx' ':!apps/admin/src/**/*.test.tsx' ':!apps/admin/src/**/*.spec.tsx'
```

## Story description template

```markdown
- Shared `ui/*` components reused: ...
- New components proposed: none / Name — purpose
- Reuse rationale: ... (required for new components; name what you considered and the specific reason it does not fit)
```

**Example: self-health status panel**

- Shared `ui/*` components reused: `Card` for the panel, `Badge` for health
  status, `Button` for refresh, `EmptyNote` for no results, `ErrorNote` for
  failures, and `Skeleton` for loading.
- New components proposed: none
- Reuse rationale: N/A

**Hypothetical example: interactive dependency map**

- Shared `ui/*` components reused: `Card` for the surrounding surface and
  `Button` for zoom controls.
- New components proposed: `DependencyMap` — an interactive graph with
  keyboard navigation between linked stories.
- Reuse rationale: `StoryRow` renders independent list entries; its slots
  cannot coordinate focus by graph edge or draw connections across rows.
  `DependencyMap` owns those interactions and composes shared `Card` and
  `Button` while using the shared focus and color tokens. On narrow screens
  it also provides a linear list of the same dependencies.

## PR description template

```markdown
## UI component reuse

<!-- Required for PRs touching admin UI (.tsx); see apps/admin/docs/ui-component-reuse-checklist.md -->

- Reused: `Card`, `Badge`, `Button` (or `none` when justifying a new component)
- New components: none / `Name` — purpose
- Reuse rationale: ... / N/A
- shadcn primitives composed: ... / none — see ui-component-reuse-checklist.md
- Raw `<select>` / `type="date"` / hand-rolled modal, menu, or tooltip: none

- [ ] Checked `apps/admin/src/components/ui/index.tsx` before proposing a component
- [ ] Preferred extending an existing shared component over creating a parallel one
- [ ] Documented the rationale in the story and PR if proposing a new component
- [ ] Ran applicable test, accessibility, and mobile checks
```

## Governed new-UI stories

This check is a prerequisite for each story below. Its implementation PR
description must state the reuse decision.

- COM-652 — epic-to-story traceability view
- COM-642 / COM-639 — backlog grooming view
- COM-641 / COM-620 — product management dashboard
- COM-601 — epic progress rollup and burndown
- COM-260 — dependency map visualization UI
- COM-245 — self-health status panel

## Enforcement

CI runs `node scripts/ui-reuse-check.mjs --selfcheck` and
`node --test scripts/ui-reuse-check.test.mjs`. For PRs touching
`apps/admin/src/**/*.tsx` (excluding `.test.tsx` and `.spec.tsx`), CI checks the
PR body for the `## UI component reuse` section and shared component names.
The [PR template](../../../.github/PULL_REQUEST_TEMPLATE.md) auto-fills the
section; replace the placeholders with your decision. Non-UI docs/config PRs
are skipped by the PR-body check.

If a new component is declared or a `.tsx` component file is added under
`apps/admin/src/components/` outside `components/ui/` (excluding tests/specs),
name it on a `New component:` or `New components:` line. Add a `Reuse rationale:`
line naming at least one existing shared component and giving a substantive
reason (at least 30 characters). CI checks for the fields and a named component;
reviewers verify that the rationale is specific and accurate.

## Reviewer checklist and definition of done

- Verify the story and PR agree, name the shared components actually reused, and
  name any new component.
- Verify each new component has a concrete rationale in both descriptions and
  that it composes or extends shared UI where practical.
- Confirm shared UI imports outside `components/ui/` come only from the
  `@/components/ui` barrel or its relative equivalent, never from Radix or
  internal modules.
- Confirm shadcn runtime dependencies remain exact-pinned and the lockfile is
  in sync.
- Verify overlays are portaled to `document.body`, fit 375px without horizontal
  scroll, meet the 44px target and mobile bottom-sheet rules, and preserve
  focus-visible rings, focus return, Dialog focus trapping, Escape dismissal,
  keyboard access, and correct ARIA semantics.
- Verify `DatePicker` specs cover selected and today states with non-colour
  cues and a visible focus ring.
- Run the fresh-grep guard and confirm no raw `<select>` or `type="date"` is
  present outside the shadcn-backed primitives.
- Confirm applicable tests, accessibility checks, and mobile checks still pass.

The story is done when the reuse decision is recorded in both descriptions,
reviewers accept any new-component rationale, the shadcn checks above are met,
and the applicable CI gates pass.
