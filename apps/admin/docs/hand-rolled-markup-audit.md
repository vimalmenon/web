# COM-1987: Admin hand-rolled markup audit

## Responsive lint results and audit scope

From `apps/admin`, `node scripts/responsive-lint.mjs` exited 0:

```text
Responsive lint (admin): 0 violation(s)
```

From the repository root, `node scripts/responsive-lint.mjs` exited 0:

```text
Responsive lint: 0 violation(s)
```

From the repository root, `node scripts/responsive-lint.mjs --selfcheck` exited 0:

```text
arbitrary fixed pixel width: OK
bare grid column count without responsive prefix: OK
whitespace-pre-wrap without break-words or break-all: OK
w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto): OK
overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide): OK
bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped): OK
bare flex-nowrap without overflow-x-auto: OK
truncate without min-w-0 or max-w-* constraint (flex child needs min-w-0 to shrink): OK
```

Responsive lint checks responsive utilities only: fixed pixel widths, bare grid column counts, `whitespace-pre-wrap`, `w-fit`/`min-w-fit`, `overflow-x-hidden`, `whitespace-nowrap`, `flex-nowrap`, and `truncate`. It has no hand-rolled markup rule, so it flagged **no files or blocks**. The inventory below comes from source inspection of all admin TSX at `511072f`, excluding `.test.tsx` and `.spec.tsx`, against the shared `components/ui` primitives. File paths are relative to `apps/admin/src`, and line references are for that revision.

| Target shared component  |  Files |  Blocks |
| ------------------------ | -----: | ------: |
| Card                     |     24 |      51 |
| Badge                    |      7 |      11 |
| Button                   |     19 |      34 |
| PageHeader               |     20 |      25 |
| EmptyNote                |     14 |      18 |
| ErrorNote                |     11 |      18 |
| Skeleton                 |      2 |       2 |
| **Total (unique files)** | **47** | **159** |

## Card

Use the shared `Card` surface without losing list, link, section, or dialog semantics.

| File                                     | Lines                                                               | Hand-rolled markup block(s) and swap note                                                                                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/AccessDeniedPage.tsx`        | 9                                                                   | Auth error `section` card with `max-w-sm p-8 shadow-sm`; keep the width and padding.                                                                                                        |
| `components/AppShell.tsx`                | 195                                                                 | Account dropdown panel `div` with `absolute rounded-card border bg-surface shadow-lg`; preserve positioning.                                                                                |
| `components/ArchitectureDiagram.tsx`     | 143, 168, 204                                                       | Diagram canvas surface, selected-node card, and node-detail panel, respectively.                                                                                                            |
| `components/ContentPipelinePage.tsx`     | 381                                                                 | Item `li` card.                                                                                                                                                                             |
| `components/ConversationDisplay.tsx`     | 29                                                                  | Conversation-turns `ul` card.                                                                                                                                                               |
| `components/OracleScopeEditor.tsx`       | 149                                                                 | Preview panel `div` with `bg-surface-muted/40`; retain the muted treatment.                                                                                                                 |
| `components/ScopeProfileCloneDialog.tsx` | 59                                                                  | Dialog panel `div` with `rounded-card bg-surface p-4`.                                                                                                                                      |
| `components/ScopeProfileEditor.tsx`      | 156                                                                 | Dialog panel `div` with `rounded-card bg-surface p-4`.                                                                                                                                      |
| `components/ScopeSandbox.tsx`            | 133, 255, 279                                                       | Warning note surface, info row, and results panel, respectively.                                                                                                                            |
| `components/ServiceAdvisorPanel.tsx`     | 169, 247, 286                                                       | Two proposal cards and a warning card, respectively.                                                                                                                                        |
| `components/SignInPage.tsx`              | 11                                                                  | Auth card `section`.                                                                                                                                                                        |
| `components/StatCard.tsx`                | 52                                                                  | Stat card wrapper `div`.                                                                                                                                                                    |
| `pages/AlertsPage.tsx`                   | 89                                                                  | Alert `li` card.                                                                                                                                                                            |
| `pages/AnomaliesPage.tsx`                | 65                                                                  | Anomaly card.                                                                                                                                                                               |
| `pages/AskPage.tsx`                      | 232, 318, 366, 392                                                  | Answer panel `div` and three history/conversation `ul` cards.                                                                                                                               |
| `pages/BacklogPage.tsx`                  | 902, 926, 962, 1072, 1511, 1528, 1540, 1558, 1639, 1735, 1805, 1841 | Twelve panels, rows, or cards: disclosure surfaces, warning surface, list/detail cards, filter/toolbar cards, sticky footer bar, and epic wrapper. Preserve disclosure and sticky behavior. |
| `pages/CoverageGapsPage.tsx`             | 182                                                                 | Gap card.                                                                                                                                                                                   |
| `pages/DashboardPage.tsx`                | 346, 447, 538, 611, 886                                             | Node `li` card, digest card, dependency card, service panel, and link card, respectively.                                                                                                   |
| `pages/LogExplorerPage.tsx`              | 184, 208                                                            | Results card `div` and log rows `ul` card.                                                                                                                                                  |
| `pages/MetricsDashboardPage.tsx`         | 198                                                                 | Chart card.                                                                                                                                                                                 |
| `pages/ReadinessPage.tsx`                | 225                                                                 | Readiness card.                                                                                                                                                                             |
| `pages/ReleaseNotesPage.tsx`             | 75                                                                  | Release note card.                                                                                                                                                                          |
| `pages/RoadmapPage.tsx`                  | 459                                                                 | Detail card.                                                                                                                                                                                |
| `pages/ServicesOverviewPage.tsx`         | 330, 393, 419                                                       | Service card/link, probe `li` card, and dialog panel, respectively.                                                                                                                         |

## Badge

Use the shared `Badge` for pill styling; retain status tones and navigation semantics.

| File                                   | Lines     | Hand-rolled markup block(s) and swap note                                                                                                                              |
| -------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/EpicInfrastructureMap.tsx` | 163, 226  | Pill spans with `Link2` and infrastructure/epic names (class lines 165/228).                                                                                           |
| `components/PhaseStepper.tsx`          | 41        | Phase pill span with manual active/done classes (class line 43).                                                                                                       |
| `pages/AlertsPage.tsx`                 | 91        | Severity span with `rounded px-2 py-0.5 text-[11px] uppercase` and `severityClass`; carry the severity tone forward.                                                   |
| `pages/BacklogPage.tsx`                | 178, 1093 | `MetaPill` span with `rounded-full bg-surface-muted px-2 py-1` (class line 179); Open story pill anchor with `rounded-full bg-primary/10 px-2 py-1` (class line 1097). |
| `pages/DashboardPage.tsx`              | 547, 783  | Dependency status pill span with border/tone (class line 549); Open pill anchor (class line 787).                                                                      |
| `pages/FeaturesPage.tsx`               | 143       | Route pill `Link` with `rounded-full border px-2 py-0.5 text-xs` (class line 146).                                                                                     |
| `pages/TraceabilityPage.tsx`           | 186, 417  | Identifier/dependency pill spans with `rounded-full border px-2 py-0.5` (class lines 186/419).                                                                         |

## Button

Use shared `Button` variants while keeping existing click, submit, and toggle behavior and accessible names.

| File                                 | Lines              | Hand-rolled markup block(s) and swap note                                         |
| ------------------------------------ | ------------------ | --------------------------------------------------------------------------------- |
| `components/AccessDeniedPage.tsx`    | 25                 | Sign out primary button with `LogOut` icon.                                       |
| `components/ChatMessageInput.tsx`    | 38                 | Send submit button with primary styling; keep submit semantics.                   |
| `components/ConversationDisplay.tsx` | 21                 | Start new conversation text button.                                               |
| `components/ContentPipelinePage.tsx` | 186, 460, 488      | Topic chip button, keep toggle, and Copy button, respectively.                    |
| `components/DesignWikiSection.tsx`   | 209                | History expand button styled as an outline action.                                |
| `components/FocusManagement.tsx`     | 197, 223, 232, 243 | Active focus selector, confirm delete, cancel, and delete controls, respectively. |
| `components/InstallPromptBanner.tsx` | 30                 | Dismiss install prompt icon button.                                               |
| `components/SignInPage.tsx`          | 45, 56             | Continue with Google primary and Try again text/ghost buttons.                    |
| `components/UpdatePromptBanner.tsx`  | 25                 | Dismiss update prompt icon button.                                                |
| `pages/AlertsPage.tsx`               | 68, 109, 117, 125  | Refresh primary; Acknowledge, Mute 1h, and Snooze 1h outline actions.             |
| `pages/AskPage.tsx`                  | 264, 287, 295, 355 | Suggested action, Confirm, Cancel, and Load threads buttons, respectively.        |
| `pages/DashboardPage.tsx`            | 430                | Generate now outline button.                                                      |
| `pages/LeadDetailPage.tsx`           | 156                | State changer toggle buttons; retain `aria-pressed`.                              |
| `pages/LogExplorerPage.tsx`          | 135, 144, 153      | Search primary; Tail latest and Ask Sophia outline buttons.                       |
| `pages/MessagesPage.tsx`             | 72, 84             | Mark Read and Delete icon buttons.                                                |
| `pages/MetricsDashboardPage.tsx`     | 147                | Load metrics primary button.                                                      |
| `pages/ReadinessPage.tsx`            | 504                | Action icon buttons; retain `aria-label` and `title`.                             |
| `pages/ScreenshotsPage.tsx`          | 317                | Viewport preset buttons.                                                          |
| `pages/ServicesOverviewPage.tsx`     | 424                | Close dialog icon/text button.                                                    |

## PageHeader

Use shared `PageHeader` while preserving heading levels, descriptions, metadata, and actions.

| File                                     | Lines        | Hand-rolled markup block(s) and swap note                                                                                                             |
| ---------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/AccessDeniedPage.tsx`        | 15           | Admin eyebrow, Access denied `h1`, and description (lines 15–23).                                                                                     |
| `components/ArchitectureDiagram.tsx`     | 101          | Architecture diagram `h2` and description.                                                                                                            |
| `components/CaptureStatusPanel.tsx`      | 142          | Capture & suggestions `h2`.                                                                                                                           |
| `components/DesignWikiSection.tsx`       | 88           | Designer agent `h2` and description.                                                                                                                  |
| `components/OracleParametersSection.tsx` | 125          | Oracle parameters `h2` and `Button` action.                                                                                                           |
| `components/OracleScopeEditor.tsx`       | 96           | Oracle scope `h2` and `Badge`/metadata.                                                                                                               |
| `components/ScopeProfileCloneDialog.tsx` | 62           | Clone profile `h2` and paragraph.                                                                                                                     |
| `components/ScopeProfileEditor.tsx`      | 159          | Dialog title `h2` and description.                                                                                                                    |
| `components/ScopeSandbox.tsx`            | 143          | Scope change sandbox `h2` and description.                                                                                                            |
| `components/ServiceAdvisorPanel.tsx`     | 130, 227     | Service change proposals and Microservice decomposition `h2` headings and descriptions.                                                               |
| `components/SignInPage.tsx`              | 17           | Admin eyebrow, Sign in `h1`, and description (lines 17–24).                                                                                           |
| `pages/AlertsPage.tsx`                   | 59           | System alerts `h2` with `text-2xl` and description.                                                                                                   |
| `pages/AskPage.tsx`                      | 160          | Ask Sophia `h2` with `Sparkles` icon and description.                                                                                                 |
| `pages/LeadDetailPage.tsx`               | 94, 104, 132 | Loading lead, Lead not found, and detail title `h2` states; the detail header is inside `Card` with badges/metadata.                                  |
| `pages/LogExplorerPage.tsx`              | 85           | Log Explorer `h2` and description.                                                                                                                    |
| `pages/MessageDetailPage.tsx`            | 26, 44, 74   | Loading message, Message not found, and subject `h2` states; retain sender metadata.                                                                  |
| `pages/MetricsDashboardPage.tsx`         | 109          | Metrics `h2` and description.                                                                                                                         |
| `pages/ReleaseNotesPage.tsx`             | 56           | Release Notes `h2` and description.                                                                                                                   |
| `pages/ServicesOverviewPage.tsx`         | 290          | Micro-Army Architecture `h2` and description containing `strong`; preserve the inline emphasis, extending `PageHeader` description support if needed. |
| `pages/WikiPage.tsx`                     | 230          | Article title `h2`, ID metadata, and `Button` action.                                                                                                 |

## EmptyNote

Use shared `EmptyNote` and retain the existing message and when it appears.

| File                                   | Lines    | Hand-rolled markup block(s) and swap note                                 |
| -------------------------------------- | -------- | ------------------------------------------------------------------------- |
| `components/OracleScopeEditor.tsx`     | 163, 178 | “No in-scope items listed” and “No out-of-scope items listed” paragraphs. |
| `components/EpicInfrastructureMap.tsx` | 222      | “No consuming epics.” paragraph.                                          |
| `components/ui/DataTable.tsx`          | 78       | Custom empty-label paragraph; swap inside shared `DataTable`.             |
| `pages/AlertsPage.tsx`                 | 85       | “No firing alerts” paragraph.                                             |
| `pages/AskPage.tsx`                    | 364, 390 | “No saved conversations yet” and “No actions run yet” paragraphs.         |
| `pages/BacklogPage.tsx`                | 911      | “No description.” paragraph.                                              |
| `pages/CodeAnalystPage.tsx`            | 487      | “No code analyses yet” text.                                              |
| `pages/QAPage.tsx`                     | 164      | “No questions yet” text.                                                  |
| `pages/ReadinessPage.tsx`              | 126, 310 | “No readiness data yet” and “No sprint/date data yet” states.             |
| `pages/ReleaseNotesPage.tsx`           | 65       | “No release notes yet.” paragraph.                                        |
| `pages/RoadmapPage.tsx`                | 466      | “No stories” paragraph.                                                   |
| `pages/ServicesOverviewPage.tsx`       | 409, 473 | “No probe data yet” and “No history available” paragraphs.                |
| `pages/StoryEpicsPage.tsx`             | 65       | “No main stories with sub-stories yet” text.                              |
| `pages/TraceabilityPage.tsx`           | 264      | “No stories linked” paragraph.                                            |

`LeadsPage`, `MessagesPage`, and `PortfolioPage` pass `emptyLabel` to shared `DataTable`; the swap at line 78 covers those callers without separate empty-state edits.

## ErrorNote

Use shared `ErrorNote` without losing alert semantics or field associations.

| File                                | Lines                   | Hand-rolled markup block(s) and swap note                                                                                                                            |
| ----------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/AppShell.tsx`           | 112                     | Danger banner with `role="alert"`.                                                                                                                                   |
| `components/ConnectionBanner.tsx`   | 14, 32                  | Two danger banners with `role="alert"`.                                                                                                                              |
| `components/ScopeProfileEditor.tsx` | 208, 235, 263, 291, 320 | Five inline validation alerts with `role="alert"` and IDs; preserve `aria-describedby` associations by extending `ErrorNote` if needed or keeping the alerts inline. |
| `components/ScopeSandbox.tsx`       | 243                     | Danger panel with `role="alert"` (class line 244).                                                                                                                   |
| `components/SignInPage.tsx`         | 39                      | Danger message paragraph with `role="alert"`.                                                                                                                        |
| `components/ui/DataTable.tsx`       | 57                      | Custom error paragraph with `role="alert"`; swap inside shared `DataTable`.                                                                                          |
| `pages/AskPage.tsx`                 | 224                     | Action result error paragraph styled as a danger panel with `role="alert"`.                                                                                          |
| `pages/BacklogPage.tsx`             | 1026, 1527              | QA evidence error paragraph and warning panel, both with `role="alert"`.                                                                                             |
| `pages/PoOverviewPage.tsx`          | 285                     | `refreshFailed` paragraph with `role="alert"`.                                                                                                                       |
| `pages/ScreenshotsPage.tsx`         | 650                     | “Could not load screenshot” paragraph with `role="alert"`.                                                                                                           |
| `pages/StoryQaReviewQueuePage.tsx`  | 358, 363                | AC required and `reviewError` paragraphs with `role="alert"`.                                                                                                        |

## Skeleton

| File                          | Lines | Hand-rolled markup block(s) and swap note                                                                                           |
| ----------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `components/ui/DataTable.tsx` | 65    | Custom five-row `animate-pulse` block with screen-reader-only Loading text; keep the loading announcement when adopting `Skeleton`. |
| `pages/ScreenshotsPage.tsx`   | 657   | “Loading…” paragraph while the screenshot image loads; candidate for `Skeleton`.                                                    |

## Suggested per-page story slices

Use these groups to organize the backlog; split each group into one story per listed page or component.

| Slice                      | Pages and components                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth screens               | `AccessDeniedPage`, `SignInPage`                                                                                                                                                                                                                                                                                                                                          |
| Shell/banners              | `AppShell`, `ConnectionBanner`, `InstallPromptBanner`, `UpdatePromptBanner`                                                                                                                                                                                                                                                                                               |
| Ask/chat                   | `AskPage`, `ChatMessageInput`, `ConversationDisplay`                                                                                                                                                                                                                                                                                                                      |
| Alerts                     | `AlertsPage`                                                                                                                                                                                                                                                                                                                                                              |
| Backlog                    | `BacklogPage`                                                                                                                                                                                                                                                                                                                                                             |
| Dashboard/infra            | `DashboardPage`, `ArchitectureDiagram`, `AnomaliesPage`                                                                                                                                                                                                                                                                                                                   |
| Logs/metrics/observability | `LogExplorerPage`, `MetricsDashboardPage`, `ScreenshotsPage`, `ServicesOverviewPage`                                                                                                                                                                                                                                                                                      |
| Scope/Oracle               | `OracleScopeEditor`, `OracleParametersSection`, `ScopeProfileCloneDialog`, `ScopeProfileEditor`, `ScopeSandbox`, `ServiceAdvisorPanel`, `PhaseStepper`, `EpicInfrastructureMap`                                                                                                                                                                                           |
| Shared UI internals        | `DataTable`                                                                                                                                                                                                                                                                                                                                                               |
| Other pages/components     | `LeadDetailPage`, `MessageDetailPage`, `MessagesPage`, `CoverageGapsPage`, `ReleaseNotesPage`, `RoadmapPage`, `ReadinessPage`, `TraceabilityPage`, `QAPage`, `StoryEpicsPage`, `WikiPage`, `CodeAnalystPage`, `FeaturesPage`, `PoOverviewPage`, `StoryQaReviewQueuePage`, `ContentPipelinePage`, `DesignWikiSection`, `CaptureStatusPanel`, `StatCard`, `FocusManagement` |

**Suggested per-page story template:** For one page or component, swap only its listed blocks to their target shared primitives. Preserve visible text, semantics, and mobile-first/responsive classes. Update the affected tests and run `npm run lint`, `node scripts/responsive-lint.mjs`, and targeted Vitest tests for that page or component.
