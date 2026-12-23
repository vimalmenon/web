# UI state spec checklist

This checklist standardizes COM-621 acceptance criteria for capturing and
folding UI state specifications into parent stories. The state specs below
define empty, loading, and error state expectations for the Health, Logs, and
Metrics views.

**Source scope:** COM-228, COM-229, COM-230, COM-231, COM-232, COM-233, and
COM-234. These IDs are the source scope for Health, Logs, and Metrics.

## When to use

Use this checklist for every new or changed admin view, or data-backed section,
that fetches data or can render zero rows. Use it for child state specs and for
the parent stories that absorb those specs.

## Capture checklist

Every empty, loading, and error state spec must record the following.

### Identity

- Spec ID.
- Parent story.
- View and route.
- Component.
- Data source or client function.
- Owner.

### Acceptance criteria

Record each state in observable **Given / When / Then** form. Criteria must
describe what a user or an assistive technology can observe, not implementation
intent.

#### Loading

- **Given** the view or section is making its initial request, **when** it is
  waiting for data, **then** the shared `Skeleton` renders with
  `aria-busy` and a screen-reader-only "Loading" label.
- Page controls remain reachable while loading.
- Refresh and retry states do not flash a misleading empty state.
- Loading does not cause layout shift.
- The state is usable mobile-first at 375px.

#### Empty

- **Given** a request succeeds with zero rows, **when** the result is shown,
  **then** the shared `EmptyNote` renders a specific message and a next action
  when applicable.
- The successful empty result is distinct from the initial pre-fetch state and
  from an error.
- The view never renders a blank panel or a bordered empty box.

#### Error

- **Given** a request fails, **when** the failure is shown, **then** the shared
  `ErrorNote` renders with `role="alert"` and a plain-language message.
- A Retry control is present where the request can be retried.
- Section-level isolation keeps other sections usable.
- The request produces no unhandled rejections.

### Cross-cutting requirements

- Reuse `components/ui` primitives: `Card`, `Badge`, `Skeleton`, `EmptyNote`,
  `ErrorNote`, and `Button`.
- Never communicate status by colour alone; include a text label or icon.
- Use a mobile-first 375px layout with no horizontal scrolling.
- Keep touch targets at least 44px (`min-h-11`).
- Provide accessible names and roles.
- Add fixtures for each state.

### Evidence required

- The component test file and test names covering each state.
- Mock or fixture data for each state.
- Coverage of at least 70% on changed code.
- Passing `tsc`, `oxlint`, `responsive-lint`, `vitest`, and build gates.

## Fold into the parent story

1. Add one acceptance-criteria bullet per state to the parent story, or add a
   compact state block, using the child spec's Given / When / Then wording.
   Keep the state spec ID in each bullet or in a **State coverage** table so
   COM-228 through COM-234 remain traceable.
2. Add the state tests and fixtures to the parent story's Test Plan. The
   Definition of Done requires all three states to be captured, implemented
   with shared primitives, tested, responsive and accessibility gates to be
   green, and coverage evidence to be attached.
3. Link the child state spec from the parent. Close the child only after its
   criteria are copied or merged and verified in the parent.
4. Do not move a parent story to Done with missing state bullets. Avoid
   duplicate wording drift between parent and child; the parent is canonical
   after fold-in.

Checklist to tick in the PR or issue:

- [ ] Loading captured
- [ ] Empty captured
- [ ] Error captured
- [ ] Fold-in verified
- [ ] IDs referenced
- [ ] Tests/fixtures added
- [ ] Gates passed

## Application: Health, Logs, Metrics

The following matrix applies the checklist consistently to the three views.

| View    | Route            | Loading                                      | Empty                                                                            | Error                                                                          | Tests                                                |
| ------- | ---------------- | -------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Health  | `/observability` | `Skeleton` per Alerts and Health probes card | `EmptyNote` for no firing alerts or no health probes reported                    | `ErrorNote` (`role="alert"`) per card with Retry                               | `apps/admin/src/pages/ObservabilityHubPage.test.tsx` |
| Logs    | `/logs`          | `Skeleton` while search is in flight         | `EmptyNote` before the first query and for zero matching lines                   | `ErrorNote` (`role="alert"`) with Retry on query failure and AI answer failure | `apps/admin/src/pages/LogExplorerPage.test.tsx`      |
| Metrics | `/metrics`       | `Skeleton` while load is in flight           | `EmptyNote` before the first load and when a service or range returns no metrics | `ErrorNote` (`role="alert"`) with Retry on load failure                        | `apps/admin/src/pages/MetricsDashboardPage.test.tsx` |

Health maps to `ObservabilityHubPage` and covers the Alerts and Health probes
cards. Logs maps to `LogExplorerPage`, and Metrics maps to
`MetricsDashboardPage`. All three use the shared UI primitives and must pass
the responsive and accessibility gates:
`node scripts/responsive-lint.mjs`, `node scripts/accessibility-lint.mjs`,
`vitest`, `tsc`, `oxlint`, and `build:admin`.

## Parent story wording template

Copy and adapt this block into a parent story:

```markdown
### State coverage

| State spec | View                    | State                 | Child spec |
| ---------- | ----------------------- | --------------------- | ---------- |
| COM-228    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-229    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-230    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-231    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-232    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-233    | Health / Logs / Metrics | Per linked state spec | [link]     |
| COM-234    | Health / Logs / Metrics | Per linked state spec | [link]     |

### Acceptance criteria

- **Loading (COM-228 through COM-234): Given** the view or section is making its
  initial request, **when** it is waiting for data, **then** the shared
  `Skeleton` renders with `aria-busy` and a screen-reader-only "Loading"
  label; controls remain reachable, refresh/retry does not flash an empty
  state, layout does not shift, and the 375px mobile layout remains usable.
- **Empty (COM-228 through COM-234): Given** a request succeeds with zero rows,
  **when** the result is shown, **then** the shared `EmptyNote` renders a
  specific message and applicable next action, distinct from pre-fetch and
  error states, without a blank panel or bordered empty box.
- **Error (COM-228 through COM-234): Given** a request fails, **when** the failure is
  shown, **then** the shared `ErrorNote` renders with `role="alert"` and a
  plain-language message, with Retry where possible; other sections remain
  usable and no unhandled rejection occurs.

Test Plan: run the component state tests and fixtures listed in the child
specs. Definition of Done: all three states are captured, implemented with
shared primitives, tested, responsive/accessibility gates are green, and
coverage evidence is attached.
```

## Review checklist

Reviewers should use this list on PRs touching Health, Logs, Metrics, or any
data-backed view:

- [ ] Loading, empty, and error behavior is specified in Given / When / Then
- [ ] Shared primitives and accessible names/roles are used
- [ ] Empty is distinct from pre-fetch and error states
- [ ] Retry and section isolation are handled where applicable
- [ ] Fixtures and focused tests cover every state
- [ ] 375px responsive, accessibility, type-check, lint, test, and build gates
      pass
- [ ] Parent story includes traceable state IDs and folded-in criteria

## Overlay primitives

Parent epic: COM-14464. Every new overlay view — modal, popover, menu, tooltip
or command palette — inherits the same state and accessibility expectations as
the rest of this checklist. Overlays are not a separate UI surface; they reuse
the shared primitives and the same loading/empty/error contract.

- Overlays compose the shared shadcn primitives from
  `apps/admin/src/components/ui/` — `Dialog`, `Tooltip`, `DropdownMenu` and
  `Command` — via the barrel. No hand-rolled modal, menu or popover markup.
- `Dialog` traps focus while open, closes on `Escape`, and restores focus to
  the trigger when closed.
- Overlays fit a 375px viewport with no horizontal scroll; trigger and close
  controls are at least 44px (`min-h-11`).
- Loading, empty and error states apply inside overlays too: `Skeleton` with
  `aria-busy`, `EmptyNote` for zero rows, and `ErrorNote` with `role="alert"`
  and Retry where applicable.
