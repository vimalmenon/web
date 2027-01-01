# Admin Console Duplication Analysis

**Analysis Date**: 2026-12-31  
**Scope**: `apps/admin/src`  
**Total Files Analyzed**: 155 (65 pages, 110 lib files)

---

## Summary

The admin console has significant duplication across multiple patterns:

| Pattern          | Occurrences | Priority |
| ---------------- | ----------- | -------- |
| Loading states   | 31 pages    | High     |
| Error states     | 36 pages    | High     |
| Card usage       | 200+ tags   | High     |
| Raw buttons      | 35 elements | High     |
| Select dropdowns | 159         | Medium   |
| Form submissions | 25          | Medium   |
| Map rendering    | 283         | Medium   |
| Dialog/Modal     | 29          | Low      |

---

## 1. State Management Duplication

### 1.1 Loading/Error/Data Pattern (31 pages)

**Pattern:**

```typescript
const [data, setData] = useState<DataType | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<Error | null>(null);

useEffect(() => {
  setLoading(true);
  fetchData()
    .then(setData)
    .catch(setError)
    .finally(() => setLoading(false));
}, []);
```

**Files affected:**

- InfrastructureServicesPage.tsx
- ImprovementsPage.tsx
- ImprovementDetailPage.tsx
- WorkPage.tsx
- WorkStoryDetailPage.tsx
- QAPage.tsx
- AnomaliesPage.tsx
- ReadinessPage.tsx
- ChatPage.tsx
- SecretsPage.tsx
- (21 more...)

**Solution:** `useAsyncData` hook (COM-84a)

---

### 1.2 Stories Data Storage (2 places)

**Location 1: ProductOwnerDataContext.tsx**

- Stores backlog items with full state management
- Handles filters, pagination, dependencies
- Used by: BacklogPage, ReadinessPage, EpicDetailPage

**Location 2: Individual page state**

- Each page fetches and stores its own story data
- WorkPage, StoryDetailPage, StoryEpicsPage all independent
- No shared cache or synchronization

**Impact:**

- Duplicate API calls
- Inconsistent data between pages
- Memory overhead

**Solution:** Create unified `StoryDataContext` (COM-84f)

---

## 2. Component Usage Duplication

### 2.1 Card Components (200+ tags)

**Top offenders:**

| Page                       | Card Tags |
| -------------------------- | --------- |
| OraclePage.tsx             | 16        |
| PoOverviewPage.tsx         | 16        |
| CreateStoryPage.tsx        | 16        |
| CodeAnalystPage.tsx        | 16        |
| LeadDetailPage.tsx         | 14        |
| ImprovementDetailPage.tsx  | 12        |
| EpicDetailPage.tsx         | 12        |
| TraceabilityPage.tsx       | 12        |
| WorkPage.tsx               | 10        |
| StoryQaReviewQueuePage.tsx | 10        |

**Missing variants:**

- DataCard (for entity display)
- FormCard (for input forms)
- InfoCard (for read-only data)
- LoadingCard (skeleton wrapper)

**Solution:** Extract typed card variants to `components/ui`

---

### 2.2 Raw Button Elements (35 instances)

**Design system violations:**

| Page                | Count  |
| ------------------- | ------ |
| AskPage.tsx         | 6      |
| BacklogPage.tsx     | 6      |
| AlertsPage.tsx      | 4      |
| SecretsPage.tsx     | 3      |
| LogExplorerPage.tsx | 3      |
| MessagesPage.tsx    | 2      |
| RoadmapPage.tsx     | 2      |
| (11 more pages...)  | 1 each |

**Solution:** Replace with `<Button>` from `components/ui` (COM-84g)

---

### 2.3 Page Headers (66 instances)

**Inconsistent patterns:**

- Some use `<div className="p-6">`
- Some use `<div className="container mx-auto p-6">`
- Some have no wrapper
- Action buttons placement varies

**Solution:** `PageLayout` component (COM-84b)

---

## 3. Form Pattern Duplication

### 3.1 Input Handling

| Pattern           | Count |
| ----------------- | ----- |
| Input fields      | 14    |
| Textarea fields   | 25    |
| Select dropdowns  | 159   |
| Checkboxes        | 2     |
| Form submissions  | 25    |
| Validation errors | 49    |

**Common patterns:**

- Manual validation in each form
- Duplicate error state handling
- Repeated `onChange` handlers

**Solution:** Shared form utilities + `useForm` hook (COM-84h)

---

### 3.2 Select Dropdown Pattern (159 instances)

```typescript
const [value, setValue] = useState('');
const handleChange = (e) => setValue(e.target.value);

<Select value={value} onChange={handleChange}>
  <option value="">Select...</option>
  <option value="a">Option A</option>
</Select>
```

**Solution:** `SelectField` component with built-in state

---

## 4. API Layer Duplication

### 4.1 Duplicate Functions

| Function                 | Files                       | Consolidate to    |
| ------------------------ | --------------------------- | ----------------- |
| answerQuestion           | helios.ts, oracle.ts        | oracle.ts         |
| listQuestions            | helios.ts, oracle.ts        | oracle.ts         |
| getLeadStageCounts       | helios.ts, leadsClient.ts   | leadsClient.ts    |
| listAgentRegistryRecords | agents.ts, agentRegistry.ts | agentRegistry.ts  |
| listBackupHistory        | api.ts, backups.ts          | backups.ts        |
| unwrapList               | api.ts (3 exports)          | Remove duplicates |
| getPOBacklogViewState    | poBacklogState.ts (3x)      | Fix exports       |

### 4.2 Duplicate Types

| Type              | Files              |
| ----------------- | ------------------ |
| AgentType         | helios.ts, po.ts   |
| BackupHistoryItem | api.ts, backups.ts |

### 4.3 API Base URLs

Both `API_BASE` and `SOPHIA_BASE` point to same URL in `helios.ts`

---

## 5. Data Processing Duplication

### 5.1 Map Rendering (283 occurrences)

```typescript
items.map((item) => (
  <Component key={item.id} {...item} />
))
```

**Solution:** `DataList` component with render prop

### 5.2 Filter + Map Pattern

Found 5 times - should be consolidated to `useFilter` hook

### 5.3 Async/Await vs Promise Chains

| Pattern         | Count |
| --------------- | ----- |
| await usage     | 231   |
| Promise .then() | 25    |
| try-catch       | 41    |

**Inconsistent error handling**

---

## 6. Event Handler Duplication

### 6.1 Handler Function Names

Common patterns across files:

- `handleClick` (in 15+ files)
- `handleChange` (in 20+ files)
- `handleSubmit` (in 15+ files)
- `handleRefresh` (in 10+ files)
- `handleClear` (in 8+ files)

### 6.2 Event Types

| Event    | Count |
| -------- | ----- |
| onClick  | 212   |
| onChange | 128   |

---

## 7. Action Buttons Duplication

| Button Type | Count |
| ----------- | ----- |
| Refresh     | 210   |
| Import      | 418   |
| Export      | 84    |
| Clear       | 71    |

**Pattern:**

```typescript
const handleRefresh = useCallback(async () => {
  setLoading(true);
  await loadData();
  setLoading(false);
}, [loadData]);
```

**Solution:** `useRefresh` hook or `ActionButton` variants

---

## 8. Navigation Pattern Duplication

### 8.1 useNavigate Usage

Found in 8 files - consistent but could be abstracted

### 8.2 Tab Navigation (15 instances)

**Pattern:**

```typescript
const [activeTab, setActiveTab] = useState('overview');

<Tabs value={activeTab} onValueChange={setActiveTab}>
  <TabsList>
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="details">Details</TabsTrigger>
  </TabsList>
</Tabs>
```

---

## 9. Component File Organization

### 9.1 Component Variants

| Component    | File Count |
| ------------ | ---------- |
| Card         | 4 files    |
| Button       | 1 file     |
| Input        | 2 files    |
| Modal/Dialog | 5 files    |

### 9.2 Missing Abstractions

- No unified `Modal` system
- No shared `EmptyState` component
- No shared `ErrorState` component
- No shared `LoadingState` component

---

## 10. lib/ Directory Issues

### 10.1 File Count

- 110 files in `lib/`
- `helios.ts`: 1,800+ lines
- `oracle.ts`: 600+ lines
- Mix of `.ts` and `.test.ts` in same directory

### 10.2 Suggested Structure

```
lib/
├── api/
│   ├── helios/
│   ├── oracle/
│   └── sophia/
├── hooks/
│   ├── useAsyncData.ts
│   ├── useFilter.ts
│   ├── useModal.ts
│   └── useForm.ts
├── utils/
│   ├── validation.ts
│   ├── formatters.ts
│   └── download.ts
└── types/
    └── index.ts
```

---

## 11. Context Providers

### 11.1 Current Contexts

| Context                 | Purpose          |
| ----------------------- | ---------------- |
| AuthContext             | Auth state       |
| HeliosDataContext       | Leads, messages  |
| ProductOwnerDataContext | Backlog, filters |
| BreadcrumbContext       | Navigation       |

### 11.2 Missing Contexts

- `StoryDataContext` (unified story storage)
- `ToastContext` (notifications)
- `ModalContext` (global modals)
- `FilterContext` (shared filters)

---

## 12. Priority Recommendations

### High Priority (Fix First)

1. **useAsyncData hook** → Eliminates 31 loading patterns
2. **PageLayout component** → Standardizes 66 PageHeader uses
3. **StoryDataContext** → Consolidates story storage
4. **Button fixes** → 35 design system violations

### Medium Priority

5. **Card variants** → 200+ Card tags
6. **SelectField component** → 159 Select dropdowns
7. **useForm hook** → 25 form submissions
8. **API consolidation** → 7 duplicate functions

### Low Priority

9. **ActionButton variants** → Refresh/Clear/Export
10. **DataList component** → 283 map renders
11. **lib/ restructure** → 110 files organization
12. **ToastContext** → Notifications

---

## 13. Impact Estimates

| Consolidation     | Lines Reduced | Files Affected | Effort        |
| ----------------- | ------------- | -------------- | ------------- |
| useAsyncData      | ~500          | 31             | 2-3 hrs       |
| PageLayout        | ~400          | 30             | 2 hrs         |
| StoryDataContext  | ~800          | 10             | 4-6 hrs       |
| Button fixes      | ~100          | 18             | 1-2 hrs       |
| Card variants     | ~600          | 40             | 4-5 hrs       |
| SelectField       | ~400          | 25             | 3 hrs         |
| useForm           | ~300          | 15             | 3-4 hrs       |
| API consolidation | ~300          | 5              | 2-3 hrs       |
| **Total**         | **~3,400**    | **174**        | **22-28 hrs** |

---

## Appendix: File Lists

### Pages with Loading State (31)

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

### Pages with Raw Buttons (18)

```
AlertsPage.tsx, AskPage.tsx, BacklogPage.tsx, CodeAnalystPage.tsx,
CreateStoryPage.tsx, DashboardPage.tsx, Epics.tsx, KnowledgeHubPage.tsx,
LogExplorerPage.tsx, MessagesPage.tsx, MetricsDashboardPage.tsx, OraclePage.tsx,
ReadinessPage.tsx, RoadmapPage.tsx, ScreenshotsPage.tsx, SecretsPage.tsx,
WikiPage.tsx
```

### Lib Files Needing Consolidation (7)

```
lib/helios.ts (split by domain)
lib/oracle.ts (merge duplicate functions)
lib/agents.ts (merge with agentRegistry.ts)
lib/api.ts (remove duplicate types)
lib/backups.ts (consolidate backup types)
lib/poBacklogState.ts (fix duplicate exports)
lib/leadsClient.ts (consolidate lead functions)
```

---

_Generated for Epic COM-84_

## 14. Duplicate / Overlapping Pages

These page pairs cover overlapping concerns and should be consolidated or
clearly differentiated.

### 14.1 Stories / Epics overlap

| Live URL                                             | Route              | Owner         | Issue                                                           |
| ---------------------------------------------------- | ------------------ | ------------- | --------------------------------------------------------------- |
| `https://admin.completeautomate.com/work/epics`      | `/work/epics`      | Workspace     | Shows epics with stories nested underneath.                     |
| `https://admin.completeautomate.com/stories/backlog` | `/stories/backlog` | Product Owner | Backlog view also surfaces epics; duplicates the epics listing. |

**Recommendation:** Retire `/stories/backlog` as an epic browser. Keep it as a
flat backlog (story-only) view or redirect it to `/work/epics` so there is a
single canonical epic entry point. Update `route-inventory.json` classification
to `merge` with target `/work/epics` once the redirect is in place.

### 14.2 Team / Agents overlap

| Live URL                                    | Route     | Owner   | Issue                                                                           |
| ------------------------------------------- | --------- | ------- | ------------------------------------------------------------------------------- |
| `https://admin.completeautomate.com/team`   | `/team`   | AI Team | Should show the org chart; currently overlaps with `/agents`.                   |
| `https://admin.completeautomate.com/agents` | `/agents` | AI Team | Lists agents; `/agents/org-chart` already redirects here with `?tab=org-chart`. |

**Recommendation:** Make `/team` the org-chart view (it is the natural URL for
a team page) and keep `/agents` as the flat agent listing. Alternatively,
redirect `/team` → `/agents?tab=org-chart` and retire the standalone `/team`
route. Either way, the two routes must not render near-identical content.

### Summary

| Area  | Pages to consolidate              | Suggested canonical route                 | Action                       |
| ----- | --------------------------------- | ----------------------------------------- | ---------------------------- |
| Epics | `/work/epics`, `/stories/backlog` | `/work/epics`                             | Retire or scope-down backlog |
| Team  | `/team`, `/agents`                | `/team` (org chart) + `/agents` (listing) | Differentiate or redirect    |

---

## 15. Navigation Restructure

### 15.1 Proposed Navigation Hierarchy

The current flat route structure should be reorganized into logical groups:

```
Home
Chat
Work
    Epic
        {epic_id}
            {story_id}&sort_by=date&priority=high
    Burn-down Chart
    UX Stylesheets
    Improvements
    YouTube Script
    Blog Script
    Marketing
Docs
    Features
    Wiki
    Knowledge Hub
    Release Notes
    Schedulers
AI Team (Org Chart)
    Oracle
    Product Owner
    Code Analyst
    Quality Analyst
    UX Designer
    Knowledge Assistant
Observability
    Logs
    Metrics
    Alerts
    Anomalies
Infrastructure
    Nodes
        List all nodes, including VMPI and homelab
    Services
        List all services, including frontends, with version numbers
    System Architecture
```

### 15.2 Route Grouping

**Work Group:**

- `/work/epics` → Epic list
- `/work/epics/:epicId` → Epic detail
- `/work/epics/:epicId/stories/:storyId` → Story detail
- `/work/stories/burndown` → Burn-down chart
- `/work/stories/improvements` → Improvements
- `/work/youtube-script` → YouTube Script
- `/work/blog-script` → Blog Script
- `/work/marketing` → Marketing

**Docs Group:**

- `/features` → Features
- `/wiki` → Wiki
- `/knowledge-hub` → Knowledge Hub
- `/release-notes` → Release Notes
- `/work/schedules` → Schedulers

**AI Team Group:**

- `/team` → Org chart (root)
- `/team/oracle` → Oracle
- `/team/product-owner/overview` → Product Owner
- `/team/code-analyst` → Code Analyst
- `/team/quality-analyst` → Quality Analyst
- `/ux-designer` → UX Designer
- `/sophia-qa` → Knowledge Assistant

**Observability Group:**

- `/logs` → Logs
- `/metrics` → Metrics
- `/alerts` → Alerts
- `/anomalies` → Anomalies

**Infrastructure Group:**

- `/infrastructure/nodes` → Nodes (new page needed)
- `/infrastructure/services` → Services
- `/system` → System Architecture

### 15.3 Implementation Approach

1. **Create route groups** using nested routes with layout components
2. **Add sidebar navigation** with collapsible sections
3. **Implement breadcrumb navigation** for deep routes
4. **Add new pages** for missing items (Nodes, Services with versions)

### 15.4 Benefits

- **Logical grouping** - Related pages are grouped together
- **Easier navigation** - Users can find features by category
- **Scalable** - New pages fit into existing groups
- **Consistent UX** - Standard navigation pattern across all sections

### 15.5 Migration Steps

1. Create `routes/` directory with grouped route files
2. Implement `NavigationLayout` component with sidebar
3. Add breadcrumb support to `BreadcrumbContext`
4. Migrate existing routes to new structure
5. Add redirect routes for old URLs
6. Update navigation tests

**Estimated Effort:** 8-12 hours

### 15.6 Missing Features & Inconsistencies

#### Missing Routes (Need New Pages)

| Proposed Nav Item          | Status     | Notes                                                     |
| -------------------------- | ---------- | --------------------------------------------------------- |
| **Work → UX Stylesheets**  | ❌ Missing | No route exists                                           |
| **Infrastructure → Nodes** | ❌ Missing | No route exists (needs new page for VMPI + homelab nodes) |

#### Route Inconsistencies

| Issue                             | Details                                                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Duplicate System Architecture** | Both `/infrastructure/architecture` (ServicesOverviewPage) and `/system` (SystemArchitecturePage) exist — likely overlap |
| **Services route naming**         | Proposed nav says "Services" but route is `/infrastructure/services` — should be consistent                              |
| **Schedulers placement**          | In proposed nav under "Docs" but route is `/work/schedules` — mismatch                                                   |

#### Routes Not in Proposed Nav (Exist in App.tsx)

These routes exist but aren't in the proposed navigation hierarchy:

**Work-related:**

- `/work/messages`, `/work/messages/:messageId`
- `/leads`, `/leads/:leadId`
- `/analytics`
- `/portfolio`
- `/stories/backlog`, `/stories/create`, `/stories/qa-review`
- `/stories/readiness`, `/stories/retro`, `/stories/grooming`
- `/work/llm-config`, `/work/page-enhancement`

**Team-related:**

- `/agents`, `/agents/:id`
- `/team/seo-agent`
- `/team/apollo`
- `/team/quality-analyst/gaps`
- `/content-strategy`

**Other:**

- `/screenshots`
- `/notifications`
- `/about`

#### Action Items

1. **Create UX Stylesheets page** under Work group
2. **Create Infrastructure Nodes page** (VMPI + homelab nodes listing)
3. **Clarify System Architecture** — decide between `/infrastructure/architecture` vs `/system`
4. **Review orphaned routes** — determine if routes not in proposed nav should be:
   - Added to navigation hierarchy
   - Kept as utility pages (no nav entry)
   - Deprecated/redirected

**Estimated Effort:** 4-6 hours for new pages + 2 hours for route cleanup
