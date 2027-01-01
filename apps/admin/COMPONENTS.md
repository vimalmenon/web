# Admin App - Detailed Component Usage by Page

This document maps all UI components, feature components, hooks, contexts, and library functions used in each page.

> **Generated:** Auto-extracted from source imports
> **Total Pages:** 70
> **Total Components:** Analyzed from imports

---

## Table of Contents

1. [Dashboard & Core](#dashboard--core)
2. [Work & Project Management](#work--project-management)
3. [Epics Management](#epics-management)
4. [Product Owner](#product-owner)
5. [Agents & AI](#agents--ai)
6. [Infrastructure & System](#infrastructure--system)
7. [Observability & Monitoring](#observability--monitoring)
8. [Analytics & Insights](#analytics--insights)
9. [Content & Knowledge](#content--knowledge)
10. [Team & Communication](#team--communication)
11. [Releases & Documentation](#releases--documentation)

---

## Dashboard & Core

### `DashboardPage.tsx`

**UI Components:**

- ``
- `Badge`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `KpiStrip`
- `PageHeader`
- `Skeleton`
- `Tabs`
- `type KpiItem`

**Feature Components:**

- `LeadStageCounts`
- `ScopeChangeSlaPanel`

**Hooks:**

- `MousePointerClick`
- `useEffect`
- `useSelfHealth`
- `useState`

**Library Functions:**

- `apiHeaders`
- `freshness`
- `generateDigest`
- `getLatestDigest`

### `About.tsx`

**UI Components:**

- `Card`
- `PageHeader`

### `AboutPage.tsx`

**UI Components:**

- `Badge`
- `Card`
- `PageHeader`

### `Analytics.tsx`

**UI Components:**

- `Card`
- `PageHeader`

---

## Work & Project Management

### `BacklogPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Select`
- `Skeleton`
- `StoriesNav`
- `StoryRow`
- `StorySpecs`
- `Tabs`
- `Tooltip`
- `TooltipContent`
- `TooltipTrigger`
- `toSpecDraft`

**Hooks:**

- `useAutoRefresh`
- `useCallback`
- `useEffect`
- `useLocation`
- `useNavigate`
- `useRef`
- `useSearchParams`
- `useState`
- `useStoryFeatures`

**Contexts:**

- ``
- `matchesBacklogFilter`
- `type BacklogFilter`
- `useProductOwnerData`

**Library Functions:**

- ``
- `DEFAULT_STORY_PROFILE`
- `DONE_STATES`
- `INTAKE_STATES`
- `PROFILE_OPTIONS`
- `STATE_TONE`
- `STORY_STATE`
- `bulkAssignEpic`
- `bulkUpdatePriority`
- `checkDuplicateStories`
- `createStoryIntake`
- `daysInState`
- `deleteStory`
- `getMainStories`
- `getStorySpecs`
- _... and 17 more_

### `CreateStoryPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `ReadinessIndicator`
- `Select`
- `Skeleton`
- `StoriesNav`
- `StoryRow`
- `Tabs`
- `Textarea`

**Hooks:**

- `useCallback`
- `useEffect`
- `useLocation`
- `usePrerequisiteReadiness`
- `useRef`
- `useState`
- `useStoryFeatures`

**Contexts:**

- `useProductOwnerData`

**Library Functions:**

- ``
- `PRIORITY_TONE`
- `checkDuplicateStories`
- `createStory`
- `createStoryFromInput`
- `decide`
- `decideNextStory`
- `formatDate`
- `getFocus`
- `getPoDigest`
- `getStoryTemplateAnalytics`
- `getStoryTemplateVersions`
- `getStoryTemplates`
- `priorityLabel`
- `recordStoryTemplateEdits`
- _... and 5 more_

### `StoryDetailPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Skeleton`
- `StoriesNav`
- `StorySpecs`
- `Textarea`
- `toSpecDraft`

**Hooks:**

- `useEffect`
- `useParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`
- `useProductOwnerData`

**Library Functions:**

- ``
- `DONE_STATES`
- `PRIORITY_TONE`
- `PROFILE_LABEL_PREFIX`
- `STORY_STATE`
- `getStorySpecs`
- `getStoryStateTone`
- `listFocusAreas`
- `priorityLabel`
- `setStorySpecs`
- `storyProfile`
- `submitAnswer`
- `type BlockedQuestion`
- `type SubmitAnswerResult`

### `WorkStoriesPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

### `WorkStoryDetailPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ErrorNote`
- `LiveRegion`

**Hooks:**

- `useCallback`
- `useEffect`
- `useParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`

**Library Functions:**

- `API_BASE`

### `StoriesGroomingPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `StoriesNav`
- `StoryRow`

**Hooks:**

- `useEffect`
- `useState`

**Contexts:**

- `useProductOwnerData`

**Library Functions:**

- `STATE_TONE`
- `STORY_STATE`
- `applySplitItems`
- `fetchSplitPreview`
- `getGroomingStatus`
- `type GroomingStatusSummary`
- `type ProposedSplitItem`

### `StoryQaReviewQueuePage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `StoriesNav`
- `Textarea`

**Hooks:**

- `useEffect`
- `useMemo`
- `useState`

**Contexts:**

- `useProductOwnerData`

**Library Functions:**

- ``
- `PRIORITY_TONE`
- `STATE_TONE`
- `STORY_STATE`
- `deriveQa`
- `getAllStorySpecs`
- `getStorySpecs`
- `priorityLabel`
- `qaReview`
- `resolveAcceptanceCriteria`
- `type QAReviewInput`
- `type StorySpecs`
- `validateVerdict`

### `ReadinessPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `DateInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `StoriesNav`

**Hooks:**

- `useCallback`
- `useEffect`
- `useNavigate`
- `useRef`
- `useState`

**Library Functions:**

- ``
- `PRIORITY_TONE`
- `STORY_STATE`
- `buildBurndownXTicks`
- `buildBurndownYTicks`
- `burndownBounds`
- `getBurndown`
- `getReadiness`
- `localIsoDate`
- `priorityLabel`
- `sevenDayWindow`
- `transitionStory`
- `validateBurndownStart`

### `RetroPage.tsx`

**UI Components:**

- ``
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `StoriesNav`

**Contexts:**

- `useProductOwnerData`

### `BurndownPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

---

## Epics Management

### `Epics.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `DateInput`
- `EmptyNote`
- `ErrorNote`
- `LiveRegion`
- `MobileFilterSheet`
- `PageHeader`
- `Select`
- `Skeleton`
- `StoriesNav`
- `StoryRow`

**Hooks:**

- `useEffect`
- `useRef`
- `useSearchParams`
- `useState`

**Library Functions:**

- ``
- `EPIC_STATES`
- `STORY_STATE`
- `applyFilters`
- `filterBySearch`
- `getBacklog`
- `getStoryStateTone`
- `isIsoDate`
- `selectMainEpics`
- `type Epic`
- `type EpicDatePreset`
- `unwrapListResponse`

### `EpicDetailPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ErrorNote`
- `LiveRegion`
- `Select`
- `Skeleton`
- `Tabs`
- `type TabOption`

**Hooks:**

- `useCallback`
- `useEffect`
- `useParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`

**Library Functions:**

- `API_BASE`
- `getAuditEntries`
- `type AuditEntry`

### `WorkPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `ErrorNote`
- `LiveRegion`
- `Select`

**Hooks:**

- `useCallback`
- `useEffect`
- `useMemo`
- `useSearchParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`

**Library Functions:**

- `API_BASE`

### `StoryEpicsPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `StoriesNav`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- `STORY_STATE`
- `getMainStories`
- `getStoryStateTone`

---

## Product Owner

### `PoOverviewPage.tsx`

**UI Components:**

- ``
- `Avatar`
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Input`
- `PONav`
- `PageHeader`
- `Select`
- `Skeleton`
- `StoryRow`

**Hooks:**

- `useCallback`
- `useEffect`
- `useNavigate`
- `useRef`
- `useState`

**Library Functions:**

- ``
- `getRecentActivity`
- `getStoryFeatureStories`
- `getStoryFeaturesRollup`
- `getStoryStateTone`
- `getWipAging`
- `isRollupStale`
- `pctOf`
- `toFeatureProgress`

### `PortfolioPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Button`
- `Card`
- `ErrorNote`

**Hooks:**

- `usePortfolio`

### `RoadmapPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PONav`
- `PageHeader`
- `Select`
- `Skeleton`
- `Tabs`

**Feature Components:**

- `ProfileScopeNotice`

**Hooks:**

- `useCallback`
- `useEffect`
- `useMemo`
- `usePageProfile`
- `useState`
- `useStoryFeatures`

**Library Functions:**

- ``
- `DONE_STATES`
- `PRIORITY_TONE`
- `PROFILE_LABEL_PREFIX`
- `STORY_STATE`
- `getRoadmap`
- `priorityLabel`
- `syncRoadmap`

### `CoverageGapsPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PONav`
- `PageHeader`
- `Select`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `PRIORITY_TONE`
- `assignStoryToEpic`
- `getCoverageGaps`
- `getStoryStateTone`
- `priorityLabel`

---

## Agents & AI

### `Agents.tsx`

**UI Components:**

- ``
- `Avatar`
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `Tabs`

**Hooks:**

- `Users`
- `useEffect`
- `useMemo`
- `useSearchParams`
- `useState`

**Library Functions:**

- `AGENTS`
- `buildTree`
- `type Agent`
- `unwrapListResponse`

### `AgentDetail.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Avatar`
- `Badge`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`

**Library Functions:**

- `listAgents`
- `type Agent`

### `OraclePage.tsx`

**UI Components:**

- ``
- `Avatar`
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `Input`
- `PageHeader`
- `Skeleton`
- `Tabs`
- `type Tone`

**Hooks:**

- `useActiveProfile`
- `useEffect`
- `useState`

**Contexts:**

- `useAuth`

**Library Functions:**

- ``
- `activateProfile`
- `answerQuestion`
- `approveProposal`
- `askQuestion`
- `buildQuotaSummary`
- `createStory`
- `deleteGuideline`
- `digestOracle`
- `focusOracle`
- `formatPct`
- `getGapReport`
- `getKnowledge`
- `getOracleFocus`
- `getProfilesDrift`
- _... and 11 more_

### `CodeAnalystPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `DataTable`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Select`
- `Skeleton`
- `Tabs`

**Hooks:**

- `useEffect`
- `useMemo`
- `useState`

**Library Functions:**

- ``
- `acceptCodeSuggestion`
- `analyzeCode`
- `approveCodeFinding`
- `dismissCodeFinding`
- `dismissCodeSuggestion`
- `getCodeCoverage`
- `getWikiArticle`
- `listCodeAnalyses`
- `listCodeFindings`
- `listCodeSuggestions`
- `listCodeSweepRuns`
- `suggestCodeStories`

### `QualityAnalystPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`
- `Select`

**Hooks:**

- `useActiveProfile`

**Library Functions:**

- `profileLabel`

### `QaGapRegisterPage.tsx`

**UI Components:**

- `AdminPageShell`

### `UxDesignerPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Skeleton`
- `Tabs`

**Hooks:**

- `useEffect`
- `useInRouterContext`
- `useState`

**Library Functions:**

- ``
- `getAgentLessonPrecedence`
- `getUxCoverage`
- `listUxSuggestionsForProfile`
- `type AgentLessonPrecedence`
- `type UxCoverageResponse`
- `type UxSuggestion`

### `ApolloPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

### `SophiaQAPage.tsx`

**UI Components:**

- `EmptyNote`
- `PageHeader`

**Hooks:**

- `useEffect`
- `useRef`
- `useSearchParams`
- `useSectionPermissions`

### `AskPage.tsx`

**UI Components:**

- `ErrorNote`
- `Input`
- `Tabs`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- ``
- `askSophia`
- `askSophiaLogs`
- `getActionLog`
- `getConversation`
- `getConversations`
- `getThreads`
- `runAction`

### `QAPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Select`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `answerQuestion`
- `createQuestion`
- `listQuestions`

---

## Infrastructure & System

### `SystemArchitecturePage.tsx`

**UI Components:**

- `PageHeader`

### `InfrastructureServicesPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`
- `ErrorNote`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `API_BASE`
- `apiHeaders`

### `ServicesOverviewPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Dialog`
- `DialogContent`
- `DialogDescription`
- `DialogHeader`
- `DialogTitle`
- `RelatedLinks`
- `Tabs`
- `Tooltip`
- `TooltipContent`
- `TooltipTrigger`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- `API_BASE`
- `apiHeaders`
- `freshness`
- `getHealthProbes`
- `getServiceHistory`

### `FeaturesPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Select`
- `Skeleton`

**Hooks:**

- `FEATURE_STATUSES`
- `useCallback`
- `useEffect`
- `useState`

### `LLMConfigPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ErrorNote`
- `LiveRegion`
- `Select`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- ``
- `createLLMConfig`
- `deleteLLMConfig`
- `getApiKeys`
- `getGlobalDefault`
- `getLLMConfigs`
- `getLLMProviders`
- `listAgentsLLMOverview`
- `testLLMConnection`
- `type AgentLLMOverview`
- `type ApiKey`
- `type LLMConfig`
- `type TestConnectionResponse`
- `updateLLMConfig`

### `SecretsPage.tsx`

**UI Components:**

- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- ``
- `createSecret`
- `deleteSecret`
- `listSecrets`
- `rotateSecret`
- `type SecretMetadata`

---

## Observability & Monitoring

### `ObservabilityHubPage.tsx`

**UI Components:**

- `Badge`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- `getAlerts`
- `getHealthProbes`

### `MetricsDashboardPage.tsx`

**UI Components:**

- `Badge`
- `EmptyNote`
- `ErrorNote`
- `Select`
- `Skeleton`

**Hooks:**

- `useState`

**Library Functions:**

- `freshness`
- `getServiceMetrics`

### `LogExplorerPage.tsx`

**UI Components:**

- `EmptyNote`
- `ErrorNote`
- `Input`
- `Select`
- `Skeleton`

**Hooks:**

- `useState`

**Library Functions:**

- `askSophiaLogs`
- `queryLogs`

### `AlertsPage.tsx`

**UI Components:**

- `EmptyNote`
- `ErrorNote`
- `RelatedLinks`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- `ackAlert`
- `getAlerts`
- `muteAlert`
- `snoozeAlert`

### `AnomaliesPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `type Tone`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `getAnomalies`
- `type Anomaly`

### `UserActivityPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Input`
- `PageHeader`
- `Select`

**Hooks:**

- `useState`

**Library Functions:**

- `queryActivity`

### `ScreenshotsPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `DateInput`
- `Dialog`
- `DialogContent`
- `DialogDescription`
- `DialogTitle`
- `EmptyNote`
- `ErrorNote`
- `Input`
- `PageHeader`
- `Select`
- `Skeleton`
- `type Tone`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- ``
- `addScreenshot`
- `createStory`
- `createStoryFromInput`
- `deleteScreenshot`
- `focusOracle`
- `getScreenshotImage`
- `getScreenshotSuggestions`
- `listScreenshots`
- `suggestScreenshot`

### `NotificationsPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `Skeleton`
- `Tabs`

**Hooks:**

- `useCallback`
- `useEffect`
- `usePushNotifications`
- `useState`

**Library Functions:**

- ``
- `deleteNotificationHistory`
- `formatDate`
- `listNotificationHistory`
- `sendCustomNotification`
- `sendTestNotification`

---

## Analytics & Insights

### `Analytics.tsx`

**UI Components:**

- `Card`
- `PageHeader`

### `ImprovementsPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`
- `ErrorNote`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `getImprovements`
- `type Improvement`
- `type Priority`
- `type Status`

### `ImprovementDetailPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ErrorNote`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useParams`
- `useState`

**Contexts:**

- `useBreadcrumbTrail`

**Library Functions:**

- ``
- `getImprovement`
- `improvementEvidence`
- `improvementStatusKey`
- `improvementStatusLabel`
- `type Improvement`
- `type Status`
- `updateImprovementStatus`

### `ImprovementsListPage.tsx`

**UI Components:**

- ``
- `AdminPageShell`
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `LiveRegion`
- `Select`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useNavigate`
- `useSearchParams`
- `useState`

**Library Functions:**

- ``
- `getImprovements`
- `type ConversionResponse`
- `type Improvement`
- `type ImprovementFilters`
- `type Priority`
- `type Scope`
- `type Status`

### `MarketingPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

### `BlogScriptPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

### `YouTubeScriptPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

### `PageEnhancementPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`

---

## Content & Knowledge

### `WikiPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`
- `Textarea`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- ``
- `getWikiArticle`
- `listWikiArticles`
- `searchWikiArticles`
- `updateWikiArticle`

### `KnowledgeHubPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `Input`
- `PageHeader`
- `Skeleton`
- `Textarea`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `listHubKnowledge`
- `publishHubKnowledge`

### `ChatPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Button`
- `Card`
- `Input`

**Hooks:**

- `User`
- `useEffect`
- `useRef`
- `useState`

### `ScriptWriterPage.tsx`

### `BlogWriterPage.tsx`

---

## Team & Communication

### `TeamPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Card`
- `Select`

**Hooks:**

- `useActiveProfile`

**Library Functions:**

- `profileLabel`

### `LeadsPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Badge`
- `Button`
- `EmptyNote`
- `Select`
- `type Tone`

**Hooks:**

- `useMemo`
- `useNavigate`
- `useState`

**Contexts:**

- `useHeliosData`

**Library Functions:**

- `LEAD_SOURCES`
- `formatTime`
- `sourceIcon`

### `LeadDetailPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `RelatedLinks`
- `Skeleton`
- `type Tone`

**Hooks:**

- `useEffect`
- `useNavigate`
- `useParams`

**Contexts:**

- `useBreadcrumbTrail`
- `useHeliosData`

**Library Functions:**

- `LEAD_STATES`
- `formatDate`
- `formatTime`

### `MessagesPage.tsx`

**UI Components:**

- `AdminPageShell`
- `Button`
- `Tooltip`
- `TooltipContent`
- `TooltipTrigger`

**Hooks:**

- `useNavigate`

**Contexts:**

- `useHeliosData`

**Library Functions:**

- `formatDate`
- `formatTime`

### `MessageDetailPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `RelatedLinks`
- `Skeleton`

**Hooks:**

- `useNavigate`
- `useParams`

**Contexts:**

- `useBreadcrumbTrail`
- `useHeliosData`

**Library Functions:**

- `formatDate`
- `formatTime`

### `SchedulesPage.tsx`

**UI Components:**

- ``
- `Badge`
- `Button`
- `Card`
- `ClearableInput`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Select`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- ``
- `REPORTING_MEDIUM_OPTIONS`
- `TARGET_OPTIONS`
- `TIMEZONE_OPTIONS`
- `isClusterOnlySchedule`
- `listSchedules`
- `previewSchedule`
- `runSchedule`
- `setScheduleEnabled`
- `updateSchedule`

---

## Releases & Documentation

### `ReleaseNotesPage.tsx`

**UI Components:**

- `EmptyNote`
- `ErrorNote`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useState`

**Library Functions:**

- `getReleaseNotes`

### `BackupsPage.tsx`

**UI Components:**

- `Badge`
- `Button`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PageHeader`
- `Skeleton`

**Hooks:**

- `useEffect`
- `useState`

**Library Functions:**

- ``
- `backupDownloadUrl`
- `createBackup`
- `listBackupHistory`
- `restoreBackup`
- `type BackupHistoryItem`

### `TraceabilityPage.tsx`

**UI Components:**

- `Badge`
- `Card`
- `EmptyNote`
- `ErrorNote`
- `PONav`
- `PageHeader`
- `Skeleton`

**Hooks:**

- `useCallback`
- `useEffect`
- `useMemo`
- `useState`
- `useStoryFeatures`

**Library Functions:**

- `PRIORITY_TONE`
- `PROFILE_LABEL_PREFIX`
- `analyzeDependencyMap`
- `getStoryStateTone`
- `getTraceability`
- `priorityLabel`

---

## Component Summary

### Most Used UI Components

| Component        | Usage Count |
| ---------------- | ----------- |
| `Card`           | 53          |
| `Badge`          | 53          |
| `ErrorNote`      | 48          |
| `Skeleton`       | 42          |
| `EmptyNote`      | 41          |
| `Button`         | 38          |
| ``               | 35          |
| `PageHeader`     | 33          |
| `AdminPageShell` | 26          |
| `Select`         | 22          |
| `Tabs`           | 12          |
| `ClearableInput` | 12          |
| `StoriesNav`     | 9           |
| `Input`          | 8           |
| `LiveRegion`     | 6           |
| `type Tone`      | 5           |
| `StoryRow`       | 5           |
| `Textarea`       | 5           |
| `Avatar`         | 4           |
| `RelatedLinks`   | 4           |

### Most Used Feature Components

| Component             | Usage Count |
| --------------------- | ----------- |
| `LeadStageCounts`     | 1           |
| `ScopeChangeSlaPanel` | 1           |
| `ProfileScopeNotice`  | 1           |

### Most Used Hooks

| Hook                       | Usage Count |
| -------------------------- | ----------- |
| `useState`                 | 47          |
| `useEffect`                | 45          |
| `useCallback`              | 22          |
| `useNavigate`              | 8           |
| `useRef`                   | 8           |
| `useParams`                | 7           |
| `useMemo`                  | 7           |
| `useSearchParams`          | 6           |
| `useStoryFeatures`         | 4           |
| `useActiveProfile`         | 3           |
| `useLocation`              | 2           |
| `Users`                    | 1           |
| `useAutoRefresh`           | 1           |
| `User`                     | 1           |
| `usePrerequisiteReadiness` | 1           |
