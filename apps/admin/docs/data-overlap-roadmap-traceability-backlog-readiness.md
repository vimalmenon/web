# Data overlap analysis: Roadmap, Traceability, Backlog, and Readiness

Discovery-only analysis for the admin application.

## Overlap summary

- **RoadmapPage and TraceabilityPage share the epic -> story tree.** RoadmapPage reads `getRoadmap()` (`GET ${SOPHIA_BASE}/po/roadmap`) and TraceabilityPage reads `getTraceability()` (`GET ${SOPHIA_BASE}/po/traceability`); both return the same epic-to-story hierarchy (epics with their stories).
- **Traceability adds dependency data on top of the shared epic -> story tree.** Its `Traceability` payload includes `dependencies` (story-to-story dependency edges, with `cross_epic`) and `shared_dependencies` (shared infrastructure dependencies with `name`, `consumers`, and `status`), plus an `orphans` list of stories without an epic. Roadmap's payload does not carry those dependency/shared-dependency fields.
- **ReadinessPage is a lens over the same backlog dataset as BacklogPage.** Both are views over the active backlog stories; ReadinessPage calls `getReadiness()` / `getBurndown()` and `transitionStory()` against the same Product Owner story data that BacklogPage lists via `getBacklog()`, rather than maintaining a separate dataset. Readiness adds readiness scoring, burndown projection, and state-transition actions on top of that shared backlog dataset.
- **CreateStoryPage is distinct.** It is an authoring workflow that calls `createStory(...)` / `createStoryFromInput(...)` to create new stories and manage improvement-item decisions; it does not render the Roadmap/Traceability epic tree or the Backlog/Readiness listing views.

## Source references

- `apps/admin/src/lib/helios.ts`: `getRoadmap`, `getTraceability`, `getBacklog`, `getReadiness`, `getBurndown`, `transitionStory`, and the `Traceability` types (`TraceabilityEpic`, `TraceabilityStory`, `DependencyLink`, `DependencyEdge`, `SharedDependency`).
- `apps/admin/src/pages/RoadmapPage.tsx`: imports `getRoadmap` and `syncRoadmap`.
- `apps/admin/src/pages/TraceabilityPage.tsx`: imports `getTraceability`.
- `apps/admin/src/pages/ReadinessPage.tsx`: imports `getReadiness`, `getBurndown`, and `transitionStory`.
- `apps/admin/src/pages/CreateStoryPage.tsx`: uses `createStory` / `createStoryFromInput` and improvement-item decisions.

Story: COM-1633
