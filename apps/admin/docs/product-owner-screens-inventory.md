# Product Owner screen inventory

Discovery-only inventory for the admin application. Each entry records the screen's route, purpose, approximate size (line count of the page source), the data it loads, and the source files it was derived from. No production code is changed by this document.

## Screen inventory (at a glance)

| Screen             | Route                         | Approx. size                        | Primary data                                                                                                                         |
| ------------------ | ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `CreateStoryPage`  | `/stories/create`             | ~815 lines (`CreateStoryPage.tsx`)  | Backlog context, prerequisite readiness, story features, PO focus/digest/next/improvements suggestions, story creation/decision APIs |
| `BacklogPage`      | `/stories/backlog`            | ~1,952 lines (`BacklogPage.tsx`)    | Backlog context (`getBacklog`), story specs, main-story groups, suggestions, QA review, intake/transition/priority/reorder mutations |
| `ReadinessPage`    | `/stories/readiness`          | ~537 lines (`ReadinessPage.tsx`)    | `getReadiness()`, `getBurndown()`, `transitionStory()`                                                                               |
| `RoadmapPage`      | `/product-owner/roadmap`      | ~610 lines (`RoadmapPage.tsx`)      | `getRoadmap()`, `syncRoadmap()`, story features                                                                                      |
| `TraceabilityPage` | `/product-owner/traceability` | ~435 lines (`TraceabilityPage.tsx`) | `getTraceability()`, derived dependency-map analysis, story features                                                                 |

## CreateStoryPage

- **Route:** `/stories/create` (registered in `apps/admin/src/App.tsx` line 107; linked as "Create Story" in `apps/admin/src/components/ui/StoriesNav.tsx`).
- **Purpose:** "Create stories and ask the AI product owner what to build or improve next." Authoring workflow with tabs for next-story suggestions, improvement items, PO digest, and composing a story (including acceptance criteria, draft description, and a story linter panel).
- **Approximate size:** ~815 lines in `apps/admin/src/pages/CreateStoryPage.tsx` (+ `CreateStoryPage.test.tsx`).
- **Data loaded:** `useProductOwnerData()` backlog/loadingBacklog/error/refreshBacklog (backlog from `getBacklog()` via `apps/admin/src/context/ProductOwnerDataContext.tsx`); `usePrerequisiteReadiness()` readiness map (calls `getReadiness()` via `apps/admin/src/lib/prerequisiteReadiness.ts`); `useStoryFeatures()` feature flags; and `lib/helios` calls `getFocus`, `setFocus`, `suggestFocus`, `suggestNext`, `suggestImprovements`, `suggestStory`, `getPoDigest`, `createStory`, `createStoryFromInput`, `decide`, `decideNextStory`.
- **Source:** `apps/admin/src/pages/CreateStoryPage.tsx` (imports/API list lines 1-55, PageHeader lines 289-293); supporting sources `apps/admin/src/context/ProductOwnerDataContext.tsx`, `apps/admin/src/lib/prerequisiteReadiness.ts`, `apps/admin/src/lib/helios.ts`, `apps/admin/src/App.tsx`, `apps/admin/src/components/ui/StoriesNav.tsx`.

## BacklogPage

- **Route:** `/stories/backlog` (registered in `apps/admin/src/App.tsx` line 106; linked as "Backlog" in `apps/admin/src/components/ui/StoriesNav.tsx`, and the default "Stories" nav entry in `apps/admin/src/nav.ts`).
- **Purpose:** "Review, prioritize, enhance, and manage product-owner stories." Supports list/board/grouped-by-main-story views, priority/status filters, search, pagination, inline specs/QA review, duplicate checks, story reordering, and auto-refresh.
- **Approximate size:** ~1,952 lines in `apps/admin/src/pages/BacklogPage.tsx` (+ `BacklogPage.test.tsx`, `BacklogPage.board.test.tsx`).
- **Data loaded:** `useProductOwnerData()` backlog/refreshBacklog and `matchesBacklogFilter` (`getBacklog()` via `apps/admin/src/context/ProductOwnerDataContext.tsx`); `useStoryFeatures()`; `useAutoRefresh()`; and `lib/helios` calls `getMainStories`, `getStorySpecs`, `suggestNext`, `checkDuplicateStories`, `pickStory`, `pickMainStory`, `updatePriority`, `transitionStory`, `reorderStory`, `setStorySpecs`, `qaReview`, `createStoryIntake`, `deleteStory` (plus `getAllStorySpecs` from the context provider).
- **Source:** `apps/admin/src/pages/BacklogPage.tsx` (imports lines 1-56, PageHeader lines 1315-1320); supporting sources `apps/admin/src/context/ProductOwnerDataContext.tsx`, `apps/admin/src/hooks/useAutoRefresh.ts`, `apps/admin/src/lib/storyFeatures.ts`, `apps/admin/src/lib/helios.ts`, `apps/admin/src/App.tsx`, `apps/admin/src/components/ui/StoriesNav.tsx`, `apps/admin/src/nav.ts`.

## ReadinessPage

- **Route:** `/stories/readiness` (registered in `apps/admin/src/App.tsx` line 110; linked as "Readiness" in `apps/admin/src/components/ui/StoriesNav.tsx`).
- **Purpose:** "Backlog health — which stories are ready to be picked up, and what's blocking the rest." Shows readiness, burndown projection, and state-transition controls.
- **Approximate size:** ~537 lines in `apps/admin/src/pages/ReadinessPage.tsx` (+ `ReadinessPage.test.tsx`).
- **Data loaded:** `lib/helios` calls `getReadiness()`, `getBurndown()`, and mutating `transitionStory(identifier, state)` (refreshes readiness + burndown after a transition); uses `StoriesNav`, `PageHeader`, priority helpers.
- **Source:** `apps/admin/src/pages/ReadinessPage.tsx` (imports lines 1-26, `refreshReadiness`/`refreshBurndown` lines ~38-50, `onMove` transition handler lines ~56-66, PageHeader lines 79-83); supporting sources `apps/admin/src/lib/helios.ts`, `apps/admin/src/App.tsx`, `apps/admin/src/components/ui/StoriesNav.tsx`.

## RoadmapPage

- **Route:** `/product-owner/roadmap` (registered in `apps/admin/src/App.tsx` line 102; linked as "Roadmap" in `apps/admin/src/components/ui/PONav.tsx`).
- **Purpose:** "Track progress by epic and focus the next product work." Renders the epic -> story hierarchy with overview view, search/state/priority/epic filters, expandable epics, and a "Sync to wiki" action.
- **Approximate size:** ~610 lines in `apps/admin/src/pages/RoadmapPage.tsx` (+ `RoadmapPage.test.tsx`).
- **Data loaded:** `lib/helios` calls `getRoadmap()` on load and `syncRoadmap()` for the sync action; `useStoryFeatures()` feature flags; local `Roadmap`/`RoadmapEpic`/`RoadmapStory` types; derived `allStories` from `roadmap.epics` + `roadmap.orphans`.
- **Source:** `apps/admin/src/pages/RoadmapPage.tsx` (imports lines 1-29, `refreshRoadmap`/`onSyncRoadmap` lines ~75-95, PageHeader lines 157-161); supporting sources `apps/admin/src/lib/helios.ts`, `apps/admin/src/lib/storyFeatures.ts`, `apps/admin/src/App.tsx`, `apps/admin/src/components/ui/PONav.tsx`.

## TraceabilityPage

- **Route:** `/product-owner/traceability` (registered in `apps/admin/src/App.tsx` line 103; linked as "Traceability" in `apps/admin/src/components/ui/PONav.tsx`).
- **Purpose:** "See how stories map to epics, blockers, and shared infrastructure." Shows summary cards (epics, stories, dependencies, cross-epic, shared infra, priority conflicts), an epic infrastructure map, dependency chains, and orphan stories.
- **Approximate size:** ~435 lines in `apps/admin/src/pages/TraceabilityPage.tsx` (+ `TraceabilityPage.test.tsx`).
- **Data loaded:** `lib/helios` call `getTraceability()` returning `Traceability` (epics/stories, `dependencies`, `shared_dependencies`, `orphans`); derived `analyzeDependencyMap` from `apps/admin/src/lib/traceabilityChains.ts` for chains/priority conflicts; `useStoryFeatures()` feature flags; renders `EpicInfrastructureMap`.
- **Source:** `apps/admin/src/pages/TraceabilityPage.tsx` (imports lines 1-9, `getTraceability()` load line ~20, PageHeader lines 63-66); supporting sources `apps/admin/src/lib/helios.ts`, `apps/admin/src/lib/traceabilityChains.ts`, `apps/admin/src/components/EpicInfrastructureMap.tsx`, `apps/admin/src/lib/storyFeatures.ts`, `apps/admin/src/App.tsx`, `apps/admin/src/components/ui/PONav.tsx`.

## Notes

- All five screens are registered in `apps/admin/src/App.tsx`; navigation lives in two places: `PONav.tsx` (Roadmap, Traceability) and `StoriesNav.tsx` (Backlog, Create Story, Readiness).
- Overlap analysis between Roadmap/Traceability and Backlog/Readiness is recorded separately in `apps/admin/docs/data-overlap-roadmap-traceability-backlog-readiness.md`.

Story: COM-1644
