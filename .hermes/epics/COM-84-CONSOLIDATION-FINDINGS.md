# COM-84: Consolidation Findings

**Epic**: Streamline admin pages — consolidate duplicated components  
**Date**: 2026-12-31  
**Scope**: apps/admin/src

---

## Executive Summary

The admin console has accumulated significant technical debt through duplicated patterns:

| Pattern                           | Occurrences | Files Affected     |
| --------------------------------- | ----------- | ------------------ |
| Loading states (`useState(true)`) | 31          | 31 pages           |
| Error states (`useState(false)`)  | 36          | 36 pages           |
| Raw `<button>` elements           | 35          | 18 pages           |
| `<Card>` usage                    | 200+        | 40+ pages          |
| Duplicate API functions           | 7           | Multiple lib files |
| Duplicate contexts                | 2           | Story data storage |

---

## 1. Data Storage Duplication

### Problem: Stories stored in multiple places

**Location 1: `context/ProductOwnerDataContext.tsx`**

- Stores backlog items with full state management
- Handles filters, pagination, dependencies
- Used by: BacklogPage, ReadinessPage, EpicDetailPage

**Location 2: Individual page state**

- Each page fetches and stores its own story data
- WorkPage, StoryDetailPage, StoryEpicsPage all have independent story storage
- No shared cache or synchronization

**Impact**:

- Duplicate API calls
- Inconsistent data between pages
- Memory overhead

**Solution**:

- Create unified `StoriesDataContext` or `StoryCacheProvider`
- Single source of truth for story data
- Implement cache invalidation strategy

---

## 2. Loading/Error State Patterns

### Pattern Found in 31+ Pages

```typescript
const [loading, setLoading] = useState(true);
const [error, setError] = useState(false);
const [data, setData] = useState<DataType | null>(null);

useEffect(() => {
  setLoading(true);
  fetchData()
    .then(setData)
    .catch(() => setError(true))
    .finally(() => setLoading(false));
}, []);
```

**Files with this pattern:**

| File                           | Lines   | Pattern Count          |
| ------------------------------ | ------- | ---------------------- |
| InfrastructureServicesPage.tsx | 34-35   | loading + error        |
| ImprovementsPage.tsx           | 48-49   | loading + error        |
| ImprovementDetailPage.tsx      | 39-40   | loading + error        |
| WorkPage.tsx                   | 402-403 | loading + error + data |
| WorkStoryDetailPage.tsx        | 39-40   | loading + error        |
| QAPage.tsx                     | 33-34   | loading + error        |
| AnomaliesPage.tsx              | 22-23   | loading + error        |
| ReadinessPage.tsx              | 43-44   | loading + error        |
| ChatPage.tsx                   | 22      | loading                |
| SecretsPage.tsx                | 17-19   | loading + error        |

**Solution**: Extract `useAsyncData` hook (COM-84a)

---

## 3. Raw Button Elements (Design System Violations)

**Total raw `<button>` elements**: 35 across 18 pages

| Page                     | Count | Locations             |
| ------------------------ | ----- | --------------------- |
| AskPage.tsx              | 6     | Search actions        |
| BacklogPage.tsx          | 6     | Drag handles, actions |
| AlertsPage.tsx           | 4     | Action buttons        |
| SecretsPage.tsx          | 3     | Form actions          |
| LogExplorerPage.tsx      | 3     | Filter actions        |
| MessagesPage.tsx         | 2     | Message actions       |
| RoadmapPage.tsx          | 2     | Navigation            |
| OraclePage.tsx           | 1     | Tab actions           |
| Epics.tsx                | 1     | Epic actions          |
| DashboardPage.tsx        | 1     | Quick actions         |
| KnowledgeHubPage.tsx     | 1     | Search                |
| CreateStoryPage.tsx      | 1     | Submit                |
| ScreenshotsPage.tsx      | 1     | Capture               |
| CodeAnalystPage.tsx      | 1     | Analysis              |
| WikiPage.tsx             | 1     | Edit                  |
| MetricsDashboardPage.tsx | 1     | Refresh               |
| ReadinessPage.tsx        | 1     | Filter                |

**Impact**:

- Inconsistent styling
- Accessibility issues
- Design system violations (16 violations in admin check)

**Solution**: Replace with `<Button>` from `components/ui`

---

## 4. Card Layout Duplication

**Total `<Card>` tags**: 200+ across 40+ pages

**Top offenders:**

| Page                       | Card Tags | Pattern           |
| -------------------------- | --------- | ----------------- |
| OraclePage.tsx             | 16        | Info cards        |
| PoOverviewPage.tsx         | 16        | Feature cards     |
| CreateStoryPage.tsx        | 16        | Form sections     |
| CodeAnalystPage.tsx        | 16        | Analysis cards    |
| LeadDetailPage.tsx         | 14        | Detail cards      |
| ImprovementDetailPage.tsx  | 12        | Improvement cards |
| EpicDetailPage.tsx         | 12        | Epic info cards   |
| TraceabilityPage.tsx       | 12        | Trace cards       |
| WorkPage.tsx               | 10        | Work items        |
| StoryQaReviewQueuePage.tsx | 10        | QA cards          |

**Common card patterns:**

1. **InfoCard** — Display entity with title/value
2. **FormCard** — Form section with header
3. **DataCard** — Data display with actions
4. **LoadingCard** — Skeleton placeholder

**Solution**: Create typed card variants in `components/ui`

---

## 5. Page Header Duplication

**Pattern found in 30+ pages:**

```typescript
<PageHeader title="Page Title" />
<div className="p-6">
  {/* content */}
</div>
```

**Inconsistent patterns:**

- Some pages wrap in `<div className="p-6">`
- Some use `<div className="container mx-auto p-6">`
- Some have no wrapper
- Action buttons placement varies

**Solution**: `PageLayout` component (COM-84b) with standardized slots

---

## 6. API Layer Duplication

### 6.1 Duplicate API Base URLs

Defined in multiple places:

- `lib/helios.ts`: `API_BASE`, `SOPHIA_BASE` (same URL)
- `lib/oracle.ts`: Hardcoded `${API_BASE}`
- Multiple other files import from helios but some hardcode

### 6.2 Duplicate Functions

| Function                   | Files                         | Action                          |
| -------------------------- | ----------------------------- | ------------------------------- |
| `answerQuestion`           | helios.ts, oracle.ts          | Consolidate to oracle.ts        |
| `listQuestions`            | helios.ts, oracle.ts          | Consolidate to oracle.ts        |
| `getLeadStageCounts`       | helios.ts, leadsClient.ts     | Consolidate to leadsClient.ts   |
| `listAgentRegistryRecords` | agents.ts, agentRegistry.ts   | Consolidate to agentRegistry.ts |
| `listBackupHistory`        | api.ts, backups.ts            | Consolidate to backups.ts       |
| `unwrapList`               | api.ts (3 exports)            | Remove duplicates               |
| `getPOBacklogViewState`    | poBacklogState.ts (3 exports) | Fix duplicate exports           |

### 6.3 Duplicate Types

| Type                | Files              | Action                    |
| ------------------- | ------------------ | ------------------------- |
| `AgentType`         | helios.ts, po.ts   | Move to shared types      |
| `BackupHistoryItem` | api.ts, backups.ts | Consolidate to backups.ts |

---

## 7. Form Validation Patterns

**Duplicate patterns in 15+ pages:**

```typescript
const [title, setTitle] = useState("");
const [titleError, setTitleError] = useState("");

const validate = () => {
  if (!title.trim()) {
    setTitleError("Title is required");
    return false;
  }
  return true;
};
```

**Pages with form validation:**

- CreateStoryPage.tsx
- CreateTaskPage.tsx
- CreateImprovementPage.tsx
- AskPage.tsx
- ScriptWriterPage.tsx
- WikiPage.tsx
- SchedulesPage.tsx

**Solution**: Create shared form validation utilities

---

## 8. Modal Patterns

**Duplicate modal handling:**

```typescript
const [isModalOpen, setIsModalOpen] = useState(false);
const [selectedItem, setSelectedItem] = useState<Item | null>(null);

const openModal = (item: Item) => {
  setSelectedItem(item);
  setIsModalOpen(true);
};

const closeModal = () => {
  setIsModalOpen(false);
  setSelectedItem(null);
};
```

**Found in:**

- BacklogPage.tsx
- WorkPage.tsx
- ImprovementsPage.tsx
- EpicDetailPage.tsx
- OraclePage.tsx

**Solution**: `useModal` hook with item management

---

## 9. Table/Grid Patterns

**Duplicate column definitions:**

```typescript
const columns = [
  { key: "name", header: "Name" },
  { key: "status", header: "Status" },
  { key: "actions", header: "Actions" },
];
```

**Found in:**

- BacklogPage.tsx
- WorkStoriesPage.tsx
- ImprovementsListPage.tsx
- AgentsPage.tsx
- AlertsPage.tsx

**Solution**: Standardized `DataTable` component with column configuration

---

## 10. Filter/Search Patterns

**Duplicate filter state:**

```typescript
const [query, setQuery] = useState("");
const [filter, setFilter] = useState("all");
const [sortBy, setSortBy] = useState("name");

const filteredItems = useMemo(() => {
  return items
    .filter((item) => {
      if (filter !== "all" && item.status !== filter) return false;
      if (query && !item.name.includes(query)) return false;
      return true;
    })
    .sort((a, b) => a[sortBy].localeCompare(b[sortBy]));
}, [items, filter, query, sortBy]);
```

**Found in:**

- BacklogPage.tsx
- WorkPage.tsx
- ImprovementsPage.tsx
- AgentsPage.tsx
- AlertsPage.tsx
- MessagesPage.tsx

**Solution**: `useFilter` hook with search, filter, sort

---

## 11. Context Provider Duplication

### 11.1 Data Contexts

| Context                   | Purpose          | Overlap |
| ------------------------- | ---------------- | ------- |
| `HeliosDataContext`       | Leads, messages  | None    |
| `ProductOwnerDataContext` | Backlog, filters | Stories |
| `AuthContext`             | Auth state       | None    |
| `BreadcrumbContext`       | Navigation       | None    |

**Gap**: No unified story/epic context

### 11.2 Suggested Consolidation

```
StoryDataContext (NEW)
├── backlog: BacklogItem[]
├── epics: Epic[]
├── stories: Story[]
├── filters: FilterState
├── loading: boolean
├── error: Error | null
├── refresh: () => Promise<void>
└── updateStory: (id, data) => Promise<void>
```

---

## 12. Component Duplication

### 12.1 Inline Components

Many pages define components inline:

```typescript
// In PoOverviewPage.tsx
function FeatureCard({ feature, done, total }) { ... }

// In OraclePage.tsx
function ScopeProfileCard({ profile }) { ... }
```

**Solution**: Extract to `components/` directory

### 12.2 Duplicate Component Patterns

| Pattern               | Found In                      | Should Be                         |
| --------------------- | ----------------------------- | --------------------------------- |
| Feature progress card | PoOverviewPage.tsx            | `<FeatureProgressCard>`           |
| Scope profile card    | OraclePage.tsx                | `<ScopeProfileCard>`              |
| Epic info card        | EpicDetailPage.tsx, Epics.tsx | `<EpicCard>`                      |
| Story row             | BacklogPage.tsx, WorkPage.tsx | `<StoryRow>` (exists but inlined) |

---

## 13. File Organization Issues

### 13.1 lib/ Directory

**Current state**: 110 files in `lib/`

**Issues:**

- No clear separation between API clients, utilities, and business logic
- `helios.ts` is 1,800+ lines (should split by domain)
- `oracle.ts` is 600+ lines
- Mix of `.ts` and `.test.ts` files in same directory

**Proposed structure:**

```
lib/
├── api/
│   ├── helios/
│   ├── oracle/
│   └── sophia/
├── hooks/
│   ├── useAsyncData.ts
│   ├── useFilter.ts
│   └── useModal.ts
├── utils/
│   └── validation.ts
└── types/
    └── index.ts
```

---

## 14. Priority Recommendations

### High Priority (Fix First)

1. **COM-84a**: Create `useAsyncData` hook → Eliminates 31 loading patterns
2. **COM-84b**: Create `PageLayout` component → Standardizes 30+ page layouts
3. **Raw buttons**: Replace 35 raw buttons → Fixes design system violations
4. **StoryDataContext**: Consolidate story storage → Eliminates duplicate fetches

### Medium Priority

5. **Card components**: Extract typed variants → Reduces 200+ Card tags
6. **Form utilities**: Shared validation → DRY 15+ form pages
7. **API consolidation**: Merge duplicate functions → Cleaner lib/

### Low Priority

8. **Table components**: Standardized DataTable → Consistent grids
9. **Modal hook**: `useModal` with item management → Cleaner modal code
10. **lib/ restructure**: Organize by domain → Maintainability

---

## 15. Impact Estimates

| Consolidation     | Lines Reduced | Files Affected | Effort        |
| ----------------- | ------------- | -------------- | ------------- |
| useAsyncData      | ~500          | 31             | 2-3 hrs       |
| PageLayout        | ~400          | 30             | 2 hrs         |
| StoryDataContext  | ~800          | 10             | 4-6 hrs       |
| Card variants     | ~600          | 40             | 4-5 hrs       |
| Button fixes      | ~100          | 18             | 1-2 hrs       |
| API consolidation | ~300          | 5              | 2-3 hrs       |
| **Total**         | **~2,700**    | **65**         | **15-21 hrs** |

---

## 16. Related Work

- **PR #933**: `fix/epic-ancestor-mapping` — touches BacklogPage.tsx, Epics.tsx
- **COM-84a-e**: Child stories for implementation
- **Design system lint**: 16 violations to fix (buttons, cards)

---

## Appendix: Full File List

### Pages with Loading State (31 files)

```
AlertsPage.tsx, AnomaliesPage.tsx, BacklogPage.tsx, ChatPage.tsx,
CodeAnalystPage.tsx, DashboardPage.tsx, EpicDetailPage.tsx, Epics.tsx,
FeaturePage.tsx, InfrastructureServicesPage.tsx, ImprovementDetailPage.tsx,
ImprovementsPage.tsx, LeadDetailPage.tsx, LogExplorerPage.tsx, MessagesPage.tsx,
OraclePage.tsx, PoOverviewPage.tsx, QAPage.tsx, ReadinessPage.tsx,
RoadmapPage.tsx, ScheduleDetailPage.tsx, SchedulesPage.tsx, SecretsPage.tsx,
StoryDetailPage.tsx, StoryEpicsPage.tsx, TraceabilityPage.tsx, WorkPage.tsx,
WorkStoriesPage.tsx, WorkStoryDetailPage.tsx, YouTubeScriptPage.tsx
```

### Pages with Raw Buttons (18 files)

```
AlertsPage.tsx, AskPage.tsx, BacklogPage.tsx, CodeAnalystPage.tsx,
CreateStoryPage.tsx, DashboardPage.tsx, Epics.tsx, KnowledgeHubPage.tsx,
LogExplorerPage.tsx, MessagesPage.tsx, MetricsDashboardPage.tsx, OraclePage.tsx,
ReadinessPage.tsx, RoadmapPage.tsx, ScreenshotsPage.tsx, SecretsPage.tsx,
WikiPage.tsx
```

### Library Files Needing Consolidation (7 files)

```
lib/helios.ts (split by domain)
lib/oracle.ts (merge duplicate functions)
lib/agents.ts (merge with agentRegistry.ts)
lib/api.ts (remove duplicate types)
lib/backups.ts (consolidate backup types)
lib/poBacklogState.ts (fix duplicate exports)
lib/leadsClient.ts (consolidate lead functions)
```
