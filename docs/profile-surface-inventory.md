# COM-312 — Profile surface inventory (admin UI)

**Purpose:** map every place the product **profile** appears in `apps/admin` so the
profile-removal work (COM-311, COM-313, COM-314, COM-315, COM-316) does not miss a
selector, notice, filter, label, helper, API parameter, or test.

**Source snapshot:** `main` at `284546a` (vimalmenon/web).
**Scope:** `apps/admin/src/**` (production source + tests). Docs/audit files are
referenced only when they describe a live surface.
**Search basis:** case-insensitive `profile`/`Profile` scan of `apps/admin/src` plus
targeted checks for `activeProfile`, `ProfileScopeNotice`, `ProfileBadge`,
`usePageProfile`, `filter*Profile*`, `PROFILE_LABEL_PREFIX`, `profile=`, and
`profile_enabled`. Result at this snapshot: **51 non-test source files** and
**62 test files** contain at least one match (complete file checklist in Appendix A).

## Terms and exclusions

- **Product profile** (the subject of COM-311): `admin`, `completeautomate`,
  `vimalmenon`; used for story `profile:<name>` labels, active-profile context,
  Oracle scope profiles, filtering, and profile badges/notices.
- **Not product profile** (do not remove as part of profile-UI cleanup):
  - `apps/admin/src/auth/cognito.ts:27` — OAuth `scopes: ['openid', 'email', 'profile']`.
  - `apps/admin/src/components/AppShell.tsx:178-230` — `ProfileMenu` is the signed-in
    account dropdown (`ariaLabel="Open profile menu for …"` / `aria-label="Profile menu"`).
  - `apps/admin/src/pages/TeamPage.tsx:228` — `Open profile →` links to an agent page
    (`/team/<agent>`), not a product profile selector.
  - `apps/admin/src/pages/PageEnhancementPage.tsx:12` — static backlog copy
    `Remove profile dropdown`; no functional profile surface.
  - `apps/admin/src/lib/agentSelfImprovement.ts:83-102` — `scope: 'profile' | 'role' |
'shared'` and `profile_id` are agent-lesson ownership scopes, not the UI profile context
    (but they do carry profile ids used by skills panels — see §5).
- **Terminology debt:** the UI alternates between “profile” and “scope profile”
  (`ScopeProfile*` components / `/api/v1/oracle/scope/profiles`).

## 1. Core profile plumbing (context, labels, filters)

- [ ] `apps/admin/src/App.tsx:100,165` — `ActiveProfileProvider` wraps `AppShell` and all routes.
- [ ] `apps/admin/src/lib/activeProfile.tsx` — the global profile state machine:
  - [ ] `ACTIVE_PROFILE_STORAGE_KEY = 'activeProfile'` and `DEFAULT_PROFILE_NAME = 'admin'` (`:15-16`).
  - [ ] `readStoredProfile` / `storeProfile` localStorage persistence (`:18-31`).
  - [ ] `resolveActiveProfile` precedence URL `?profile=` → localStorage → server active profile, with fallback notice copy `Profile '<x>' was not found; using <y>.` (`:35-57`).
  - [ ] `ActiveProfileContextValue` / `DEFAULT_CONTEXT` exposes `profiles`, `activeProfile`, `serverActiveProfile`, `allocations`, `loading`, `error`, `fallbackNotice`, `setActiveProfile`, `reload` (`:59-82`).
  - [ ] `ActiveProfileProvider` syncs the URL query param (`profile=...`), storage, and server state (`:84-220`).
  - [ ] `useOptionalActiveProfile` / `useActiveProfile` hooks (`:224-230`).
- [ ] `apps/admin/src/lib/profileLabels.ts` — `PROFILE_LABELS` (`admin`, `completeautomate`, `vimalmenon`), `profileLabel()` label/fallback/`Unassigned` (`:1-18`).
- [ ] `apps/admin/src/lib/profileScope.ts` — page-level profile scope:
  - [ ] `PageProfileScope` and `usePageProfile()` (`:6-28`).
  - [ ] `filterStoriesForProfile` / alias `filterByActiveProfile` (`:31-44`).
  - [ ] `profileFeatureSet` and `filterFeaturesForProfile` (`:46-80`).
- [ ] `apps/admin/src/lib/po.ts` — story-profile domain helpers:
  - [ ] `PROFILE_LABEL_PREFIX = 'profile:'` (`:127`), `PROFILE_OPTIONS`, `STORY_PROFILES`, `DEFAULT_STORY_PROFILE` (`:129-137`).
  - [ ] `storyProfile(labels)` and `matchesProfileFilter(item, profile)` (`:140-152`).
- [ ] `apps/admin/src/lib/stories.ts` — `filterStoriesByProfile` plus aliases `filterByProfile`, `filterStoriesBySelectedProfile` (`:11-22`).
- [ ] `apps/admin/src/lib/scopeQuota.ts` — `buildQuotaSummary` maps allocations/profile targets and labels (`:57-88`).

## 2. Global shell, switcher, badges and notices

- [ ] `apps/admin/src/components/ActiveProfileSwitcher.tsx` — **profile selector component**:
  - [ ] `useActiveProfile` select with `aria-label="Product profile"`, sr-only `Active profile` label, loading/empty placeholder copy (`Loading profiles…`, `No profiles`, `No profiles available.`), `ProfileBadge` `Active: <label>`, live region announcement `Active profile changed to <label>.` (`:7-62`).
  - **Mount status:** exported from `AppShell.tsx:176` but no production `<ActiveProfileSwitcher` call site exists in `apps/admin/src` at this snapshot; only tests render it. COM-316 should decide remove vs re-wire/remove export.
- [ ] `apps/admin/src/components/AppShell.tsx` — consumes `{ error: profileError, fallbackNotice, reload }` from `useActiveProfile()` (`:6,33`); renders profile error banner (`Using the default profile.`) and fallback notice banner (`:136-151`); re-exports `ActiveProfileSwitcher` (`:176`). `ProfileMenu` (`:178-230`) is the account menu, not a product profile control.
- [ ] `apps/admin/src/components/ProfileBadge.tsx` — shared `Badge` wrapper rendering `profileLabel` + neutral/info tone (`:5-35`); used by switcher, notice, `StoryRow`, Backlog, Oracle, Roadmap, StoryDetail, Traceability.
- [ ] `apps/admin/src/components/ProfileScopeNotice.tsx` — shared status notice (`role="status"`, `data-profile-scope={mode}`) with modes `scoped`, `all-profile`, `fallback` and copy `Showing <profile>`, `All-profile totals — this view cannot filter by profile yet.`, `Profile filter unavailable — showing all-profile totals.` (`:3-41`).
- [ ] `apps/admin/src/components/ui/StoryRow.tsx:74,94-96` — `Profile: <Badge>` on every story row with a `profile:*` label (cross-cutting list surface).

## 3. Profile management UI (likely retained; verify with COM-311)

- [ ] `apps/admin/src/pages/OraclePage.tsx` — profile/scope management home:
  - [ ] active profile context (`:141-147`), activation switcher flow (`:203-270`), `FocusManagement` for active profile (`:608`), Scope profiles card/list/new/edit/clone/history/activation controls (`:1127-1341`), `ProfileBadge` (`:1229-1231`), timeline modal (`:1322-1325`), profile editor dialogs (`:1350-1375`), `ProfileProgressPanel` for `activeProfile` (`:1380`), quota/drift/health and activation preview state.
- [ ] `apps/admin/src/components/ScopeProfileEditor.tsx` — create/edit scope profile dialog, title `New scope profile` / `Edit <label>`, copy about activation, close/create labels (`:24-185`).
- [ ] `apps/admin/src/components/ScopeProfileFormFields.tsx` — profile name/label/scope/out-of-scope fields and error ids (`:50-255`).
- [ ] `apps/admin/src/components/ScopeProfileCloneDialog.tsx` — `Clone profile`, `Profile name`, clone error copy (`:56-135`).
- [ ] `apps/admin/src/components/ScopeProfileTimeline.tsx` — `Change history — <label>` (`:26-80`).
- [ ] `apps/admin/src/components/scopeProfileEditorHelpers.ts` — save error copy (`:37`).
- [ ] `apps/admin/src/components/ScopeActivationApproval.tsx` — `Confirm scope change — <label>` and activation confirmation copy (`:33-36`).
- [ ] `apps/admin/src/components/ScopeAllocationEditor.tsx` — allocation copy referencing profiles and 100% totals (`:57,96-99,133,162`).
- [ ] `apps/admin/src/components/ScopeChangeRequests/ScopeChangeImpactPreview.tsx` — allocation impact rows labelled by `profileLabel(profile.name)` (`:78-97`).
- [ ] `apps/admin/src/components/FocusManagement.tsx` — `Focus profile` select, profile-label options, fallback/inherited copy, derive action (`:8-72,91,173`).
- [ ] `apps/admin/src/components/useFocusManagement.ts` — chosen profile defaults from `activeProfile`/first profile/`admin`, profile-scoped mutations (`:15-95`).
- [ ] `apps/admin/src/components/ProfileProgressPanel.tsx` — profile progress card keyed by `profile`, `ProfileScopeNotice`, `Progress for <profile>`, feed/chat calls (`:26-132`).
- [ ] `apps/admin/src/components/AgentManagementPanel.tsx` — profile enablement badges and editable fieldset (`AGENT_PROFILES`, `profile_enabled`) (`:46,75-76,158,201-208,230,430-444`).
- [ ] `apps/admin/src/components/AgentSkillsPanel.tsx` — `Profile: <label>` line, `Active profile` badge, profile-scoped skill/objective summary, scope chips (`profile_role`, `profile`, `role`, `shared`) (`:23-45,84-114,150,183-231`).
- [ ] `apps/admin/src/components/AgentImprovementTrendsPanel.tsx` — profile-scoped trends load/filter, `Showing agents enabled for the <label> profile.`, empty copy (`:315-341,367,400`).

## 4. Page-by-page profile surfaces

### DashboardPage (`apps/admin/src/pages/DashboardPage.tsx`)

- [ ] `ProfileScopeNotice` with `mode={scope.error ? 'fallback' : 'all-profile'}` (`:559,583-588`).
- [ ] `DailyDigestCard key={scope.profile} profile={scope.profile}` and `getLatestDigest(profile)` (`:367-387,591`).

### BacklogPage (`apps/admin/src/pages/BacklogPage.tsx`)

- [ ] Optional active-profile context: `useOptionalActiveProfile`, `scopeProfiles`, `sharedActiveProfile` (`:61-63,622-624`); syncs `profileFilter` to `sharedActiveProfile` on change (`:657-661`); switching filter can call `activeProfileContext.setActiveProfile(value)` (`:2272-2273`).
- [ ] Profile filter state/options: `profileFilter` / `intakeProfile` (`:647-648,750`), intake create sends `profile: intakeProfile` (`:1072`), resets to `DEFAULT_STORY_PROFILE` (`:1081`), options from `PROFILE_OPTIONS` plus observed story profiles and active profile (`:1189-1211`), `matchesProfileFilter` filter application (`:1312`), clear profile filter / filter chips / count copy (`:445-478,1240-1265,2202`), `profile` filter key in URL/filter state (`:1270`).
- [ ] Selectors: “Profile” intake selector (`aria-label="Profile"`, `:2076-2081`); backlog filter selector (`aria-label="${STORY_STATE.BACKLOG} profile"`, `:2261-2266`).
- [ ] Story factor allocation label `profileLabel(profile) ... allocationWeight%` (`:561-563`); `ProfileBadge` in view/filter (`:473-478`).

### CreateStoryPage (`apps/admin/src/pages/CreateStoryPage.tsx`)

- [ ] `useOptionalActiveProfile` + `activeDefaultProfile` fallback to `DEFAULT_STORY_PROFILE` (`:77-78`); `profile` state, `profileTouchedRef`, `profileOptions` from `PROFILE_OPTIONS` + active + current (`:110-122`); resets touched flag (`:336`).
- [ ] Selector 1: “New story profile” (`id="new-story-profile"`, `:596-607`) + note `New story gets the label profile:{profile}.` (`:608`).
- [ ] Selector 2: “Profile” (`aria-label="Story profile"`, `:1001-1005`) + note `This story will get the label profile:{profile}.` (`:1009`).
- [ ] Story creation sends profile: `createStory(..., profile)` (`:378,387`); `createStoryFromInput(text, profile, ...)` (`:446`).
- [ ] `FocusManagement` rendered (`:554`) without explicit profile props (inherits fallback/default context).

### FeaturesPage (`apps/admin/src/pages/FeaturesPage.tsx`)

- [ ] `usePageProfile` keyed catalog (`:23-24`), `getFeatures(profile)` (`:39-45`), `filterFeaturesForProfile` (`:52`), `ProfileScopeNotice` (`:70-75`).
- [ ] **COM-314 removes these** (notice + filtering).

### StoriesGroomingPage (`apps/admin/src/pages/StoriesGroomingPage.tsx`)

- [ ] `usePageProfile` (`:41-42`), `filterStoriesForProfile` (`:44-46`), `getGroomingStatus(profile)` (`:65,82`), `ProfileScopeNotice` (`:144-146`).

### RoadmapPage (`apps/admin/src/pages/RoadmapPage.tsx`)

- [ ] `usePageProfile` (`:75-80`), `getRoadmap(profile)` / `syncRoadmap(profile)` (`:96,129`), local `filterStoriesForProfile` for epics/orphans (`:108-117`), `ProfileScopeNotice` (`:210-216`), `ProfileBadge` on `profile:` labels (`:594-599`).

### OraclePage (`apps/admin/src/pages/OraclePage.tsx`)

- [ ] Covered in §3 (profile management) plus active-profile consumption (`:141-147,203-270,608,1229,1322,1380`).

### PoOverviewPage (`apps/admin/src/pages/PoOverviewPage.tsx`)

- [ ] `usePageProfile` (`:183-188`), `getStoryFeaturesRollup(profile)` (`:222`), `getRecentActivity(10, profile)` (`:247`), `getWipAging(...profile)` (`:263`), `getStoryFeatureStories(feature, profile)` (`:87`), `ProfileScopeNotice` (`:352-358`), `FeatureCard profile={profile}` (`:404,415`).

### UxDesignerPage (`apps/admin/src/pages/UxDesignerPage.tsx`)

- [ ] Page description `What the UX agent sees and proposes for the active profile.` (`:115`); `usePageProfile` (`:91-95`), profile-keyed loaders `getUxCoverage`, `listUxSuggestionsForProfile`, `getAgentLessonPrecedence('ux-designer', profile)` (`:24-29,100-103`), `ProfileScopeNotice` (`:126-131`), coverage empty copy `…for this profile yet.` (`:178`), suggestions empty copy (`:277`), suggestion card `Profile: {suggestion.profile || profile}` (`:323`), scope labels `profile/role/shared` (`:369`).

### CodeAnalystPage (`apps/admin/src/pages/CodeAnalystPage.tsx`)

- [ ] `usePageProfile` (`:118-123`), `listCodeAnalyses(profile)` / `listCodeSuggestions(profile)` (`:157,166`), `ProfileScopeNotice` (`:383-388`).

### DashboardPage, FeaturesPage, StoriesGroomingPage — see above.

### AgentsPage (`apps/admin/src/pages/Agents.tsx`)

- [ ] `useActiveProfile` (`:61`); `profileEnabled` map and `isAgentEnabledForProfile` filtering of agent directory (`:69-80`); conditional tabs for `blog-writer` and `youtube-script` based on profile enablement (`:109-112`); renders profile-aware `AgentImprovementTrendsPanel` (`:125`) and `AgentSkillsPanel` (`:195`) and `AgentManagementPanel` (manage tab).

### QualityAnalystPage (`apps/admin/src/pages/QualityAnalystPage.tsx`)

- [ ] Header profile selector: label `Profile`, `aria-label="Active profile"`, options `All profiles` + scope profiles, `value={activeProfile}`, disabled/loading (`:60-90`); role overview copy `across all profiles` (`:110`).

### TeamPage (`apps/admin/src/pages/TeamPage.tsx`)

- [ ] Header profile selector: label `Profile`, `aria-label="Active profile"`, options `All profiles` + scope profiles (`:122-151`); description `Org chart of the autonomous agents and the profiles that scope their work.` (`:134`). `Open profile →` (`:228`) is an agent-page link (see Terms/exclusions).

### StoryDetailPage (`apps/admin/src/pages/StoryDetailPage.tsx`)

- [ ] `storyProfile(labels)` → `profileName` (`:48`), strips `profile:` labels from other labels (`:50`), loads focus areas for profile (`:59-84`), “Product profile” field with `ProfileBadge` (`:128-131`), `Unassigned profile — no focus is inherited.` empty state (`:137-139`).

### TraceabilityPage (`apps/admin/src/pages/TraceabilityPage.tsx`)

- [ ] `ProfileBadge` for `profile:` labels in label list (`:410-415`).

### Other pages with profile references

- [ ] `apps/admin/src/pages/PageEnhancementPage.tsx:12` — static backlog string only; no functional surface.
- [ ] `apps/admin/src/pages/TeamPage.tsx` / `Agents.tsx` agent pages: profile context propagates into `AgentSkillsPanel` via `AgentDetail.tsx:158` and `AgentTreeNode.tsx:107`.

## 5. Components that consume profile indirectly

- [ ] `apps/admin/src/components/ui/StoryRow.tsx` — renders `Profile:` badge from story labels (`:74,94-96`).
- [ ] `apps/admin/src/components/AgentTreeNode.tsx:107` and `apps/admin/src/pages/AgentDetail.tsx:158` — render `AgentSkillsPanel` which reads active profile context.
- [ ] `apps/admin/src/components/ProfileProgressParts.tsx` — types/parts for profile progress feed (no literal `profile` UI label, but part of `ProfileProgressPanel`).
- [ ] Related allocation UI without literal `profile` keyword: `ScopeAllocationProposals.tsx`, `ScopeQuotaSummary.tsx` (consume scope allocation/quota profiles via helpers).

## 6. Data / API layer profile query parameters

- [ ] `apps/admin/src/lib/helios.ts`:
  - [ ] `withProfileQuery(url, profile)` appends `profile=` (`:21-24`).
  - [ ] `getBacklog({profile})` `/po/backlog?profile=` (optional; `ProductOwnerDataContext.tsx:109` calls without profile) (`:539-549`).
  - [ ] `getRecentActivity` `/po/recent-activity?profile=` (`:420-433`).
  - [ ] `getWipAging` `/po/wip-aging?profile=` (`:435-455`).
  - [ ] `getGroomingStatus` `/po/grooming/status?profile=` (`:590-605`).
  - [ ] `getUxCoverage` `/api/v1/ux/coverage?profile=` (`:630-640`).
  - [ ] `listUxSuggestionsForProfile` `/api/v1/ux/suggest-stories?...&profile=` (`:648-660`).
  - [ ] `getStoryFeaturesRollup` `/api/v1/story-features/rollup?profile=` (`:708-717`).
  - [ ] `getStoryFeatureStories` `/api/v1/story-features/:feature/stories?profile=` (`:730-746`).
  - [ ] `getRoadmap` / `syncRoadmap` `/po/roadmap` and `/po/roadmap/sync` with profile (`:828-842`).
  - [ ] `getLatestDigest` `/api/v1/digest/latest?profile=` (`:2188-2197`).
  - [ ] `listCodeAnalyses` `/api/v1/code/analyses?profile=` (`:2251-2260`).
  - [ ] `listCodeSuggestions` `/api/v1/code/suggest-stories?profile=` (`:2411-2420`).
  - [ ] Story creation sends `profile` in body: `createStory` (`:1258-1277`), `createStoryIntake` (`:1292-1308`), `createStoryFromInput` (`:1378-1391`).
- [ ] `apps/admin/src/lib/features.ts:45-50` — `getFeatures(profile?)` → `/api/v1/features?profile=`.
- [ ] `apps/admin/src/lib/agents.ts:527-558` — `listAgents(fetchImpl, profile?)` → `/agents?profile=`; `listAgentRegistryRecords(profile?)` → `/agent-registry/records?profile=`.
- [ ] `apps/admin/src/lib/agentRegistry.ts` — `AGENT_PROFILES`, `profile_enabled` fields/validation (`Select at least one profile.`), `listAgentRegistryRecords` (`:4-25,100-101,172`).
- [ ] `apps/admin/src/lib/agentSkills.ts` — profile-scoped `getAgentSkillSummary` (`/api/v1/agent-skills/:id/summary?profile=`), `getAgentObjectives` (`/api/v1/agent-objectives/:id?profile=`), `useAgentSkillsForProfile` (`:9-172`).
- [ ] `apps/admin/src/lib/agentSelfImprovement.ts:83-102,149-153` — lesson scope types + `getAgentLessonPrecedence(agentId, profileId)` `?profile_id=`.
- [ ] `apps/admin/src/lib/agentImprovementTrends.ts:59-98,172-197` — trends request `?profile=`, `agentEnabledForProfile`, `filterAgentTrendsForProfile`.
- [ ] `apps/admin/src/lib/oracle.ts` — profile/scope API surface:
  - [ ] focus-area endpoints accept `profile` query/body (`listFocusAreas`, `addFocusArea`, `activateFocusArea`, `deleteFocusArea`, `clearActiveFocus`, `deriveFocusAreas`) (`:309-412`).
  - [ ] `ScopeProfile*` types and `activeProfile` response mapping (`:997-1169`).
  - [ ] `getScopeProfileState` `/api/v1/oracle/scope/profiles` (`:1161-1176`).
  - [ ] progress/timeline/drift/health/quota/activation-preview/activate/create/update/clone/allocation-proposals endpoints (`:1232-1505`).
- [ ] `apps/admin/src/lib/stories.ts`, `po.ts`, `profileScope.ts`, `profileLabels.ts`, `scopeQuota.ts` — profile label/filter/helper contract (see §1).

## 7. Mocks and fixtures

- [ ] `apps/admin/src/mocks/fixtures.ts` — story fixtures with `profile:admin` labels (`:127-224`), `scopeProfiles` fixture (`:865`), agent skill/objective fixtures with `profile_id: 'completeautomate'`, `scope: 'profile_role'/'profile'`, `scope_key: 'profile:completeautomate'`, empty `profile_id` entries (`:1295-1528`).
- [ ] `apps/admin/src/mocks/handlers.ts` — `scopeProfiles` map, `profileFocusAreas` map, focus-area handlers defaulting `profile` to `admin`, `/oracle/scope/profiles` CRUD with `active_profile: 'admin'` (`:22-292`); agent registry fixture `profile_enabled: ['admin','completeautomate','vimalmenon']` (`:474`).

## 8. Tests and compliance coverage (update with removals)

All 62 test files with profile references are listed in Appendix A.2. Key suites to
adjust/remove with the UI surfaces above:

- [ ] `apps/admin/src/lib/activeProfile.test.tsx` (provider, URL/localStorage fallback, context) and `profileScope.test.ts`, `profileLabels.test.ts`, `profile.test.ts`, `stories.test.ts`.
- [ ] `apps/admin/src/components/AppShell.test.tsx` (profile error/fallback banner; `ActiveProfileSwitcher` describe block), `ProfileProgressSwitcher.test.tsx`, `ProfileScopeNotice.test.tsx`, `ProfileBadge.test.tsx`, `ProfileProgressPanel.test.tsx`, `FocusManagement.test.tsx`.
- [ ] `apps/admin/src/pages/BacklogPage.test.tsx`, `CreateStoryPage.test.tsx`, `FeaturesPage.test.tsx`, `StoriesGroomingPage.test.tsx`, `DashboardPage.test.tsx`, `PoOverviewPage.test.tsx`, `UxDesignerPage.test.tsx`, `CodeAnalystPage.test.tsx`, `RoadmapPage.test.tsx`, `Agents.test.tsx`, `QualityAnalystPage.test.tsx`, `TeamPage.test.tsx`, `StoryDetailPage.test.tsx`, `TraceabilityPage.test.tsx`, `OraclePage.test.tsx`, `AgentDetail.test.tsx`.
- [ ] `apps/admin/src/compliance-tests/complianceResponsive.test.tsx`, `complianceBadge.test.tsx`, `complianceStates.test.tsx` (profile scope fixtures).
- [ ] Scope/profile management suites: `ScopeProfileEditor.test.tsx`, `ScopeProfileCloneDialog.test.tsx`, `ScopeProfileTimeline.test.tsx`, `ScopeActivationApproval.test.tsx`, `ScopeAllocationEditor.test.tsx`, `ScopeAllocationProposals.test.tsx`, `ScopeChangeRequestsPanel.test.tsx`, `ScopeQuotaSummary.test.tsx`, `oracle.test.ts`, `helios.test.ts`.
- [ ] Agent suites: `AgentManagementPanel.test.tsx`, `AgentSkillsPanel.test.tsx`, `AgentImprovementTrendsPanel.test.tsx`, `AgentTreeNode.test.tsx`, `agentRegistry.test.ts`, `agentSkills.test.tsx`, `agentSelfImprovement.test.ts`, `agentImprovementTrends.test.ts`.
- [ ] Fixture/mocks: `mocks/handlers.test.ts`; incidental mentions in `BlogScriptPage.test.tsx`, `BurndownPage.test.tsx`, `Epics.test.tsx`, `ImprovementsPage.test.tsx`, `MarketingPage.test.tsx`, `POBacklog.test.tsx`, `PageEnhancementPage.test.tsx`, `WorkStoriesPage.test.tsx`, `YouTubeScriptPage.test.tsx`, `test/landmarks.test.tsx`.

## 9. Disposition checklist for follow-on stories

- [ ] **COM-313 (story form):** remove `CreateStoryPage` profile state/selectors/notes/label assignment; also inspect `BacklogPage` intake profile selector + `createStoryIntake(profile)` since it also creates stories with profile labels.
- [ ] **COM-314 (Features):** remove `FeaturesPage` `usePageProfile`, `filterFeaturesForProfile`, `ProfileScopeNotice`, and `getFeatures(profile)` argument.
- [ ] **COM-315 (remaining pages):** remove/adjust Dashboard, Backlog, StoriesGrooming, Roadmap, PoOverview, UxDesigner, CodeAnalyst, Agents, StoryDetail, Traceability, QualityAnalyst/Team selectors, Oracle active-profile filtering/management entry points as decided by COM-311/COM-316; do not miss Roadmap/StoryDetail/Traceability/QualityAnalyst/Team, which are not named verbatim in COM-315's description.
- [ ] **COM-316 (global switcher):** decide whether to remove the unmounted `ActiveProfileSwitcher` component/export/tests and `AppShell` profile error/fallback banners; keep or rename the account `ProfileMenu`.
- [ ] Decide whether `ProfileScopeNotice`, `ProfileBadge`, `StoryRow` profile badge, and profile-label helpers become unused after page cleanup (remove dead code + tests) or remain for profile-management views.
- [ ] Preserve profile-management surfaces unless separately decommissioned: Oracle “Scope profiles” tab/editor/clone/history/activation/allocation UI and agent profile-enablement management.
- [ ] Re-run focused compliance/vitest/tsc/oxlint/responsive-lint after each removal and update this checklist.

## Appendix A — Complete match file checklist

Generated with `rg`/`grep -Eli '\\b(profile|profiles|Profile|Profiles)\\b' apps/admin/src --include='*.ts' --include='*.tsx'` at `284546a`.

### A.1 Non-test source files (51)

- [ ] `src/auth/cognito.ts` (OAuth profile scope — exclude)
- [ ] `src/components/ActiveProfileSwitcher.tsx`
- [ ] `src/components/AgentImprovementTrendsPanel.tsx`
- [ ] `src/components/AgentManagementPanel.tsx`
- [ ] `src/components/AgentSkillsPanel.tsx`
- [ ] `src/components/AppShell.tsx`
- [ ] `src/components/FocusManagement.tsx`
- [ ] `src/components/ProfileBadge.tsx`
- [ ] `src/components/ProfileProgressPanel.tsx`
- [ ] `src/components/ProfileScopeNotice.tsx`
- [ ] `src/components/ScopeActivationApproval.tsx`
- [ ] `src/components/ScopeAllocationEditor.tsx`
- [ ] `src/components/ScopeChangeRequests/ScopeChangeImpactPreview.tsx`
- [ ] `src/components/ScopeProfileCloneDialog.tsx`
- [ ] `src/components/ScopeProfileEditor.tsx`
- [ ] `src/components/ScopeProfileFormFields.tsx`
- [ ] `src/components/ScopeProfileTimeline.tsx`
- [ ] `src/components/scopeProfileEditorHelpers.ts`
- [ ] `src/components/ui/StoryRow.tsx`
- [ ] `src/components/useFocusManagement.ts`
- [ ] `src/lib/activeProfile.tsx`
- [ ] `src/lib/agentImprovementTrends.ts`
- [ ] `src/lib/agentRegistry.ts`
- [ ] `src/lib/agentSelfImprovement.ts`
- [ ] `src/lib/agentSkills.ts`
- [ ] `src/lib/agents.ts`
- [ ] `src/lib/features.ts`
- [ ] `src/lib/helios.ts`
- [ ] `src/lib/oracle.ts`
- [ ] `src/lib/po.ts`
- [ ] `src/lib/profileLabels.ts`
- [ ] `src/lib/profileScope.ts`
- [ ] `src/lib/scopeQuota.ts`
- [ ] `src/lib/stories.ts`
- [ ] `src/mocks/fixtures.ts`
- [ ] `src/mocks/handlers.ts`
- [ ] `src/pages/BacklogPage.tsx`
- [ ] `src/pages/CodeAnalystPage.tsx`
- [ ] `src/pages/CreateStoryPage.tsx`
- [ ] `src/pages/DashboardPage.tsx`
- [ ] `src/pages/FeaturesPage.tsx`
- [ ] `src/pages/OraclePage.tsx`
- [ ] `src/pages/PageEnhancementPage.tsx` (static copy only)
- [ ] `src/pages/PoOverviewPage.tsx`
- [ ] `src/pages/QualityAnalystPage.tsx`
- [ ] `src/pages/RoadmapPage.tsx`
- [ ] `src/pages/StoriesGroomingPage.tsx`
- [ ] `src/pages/StoryDetailPage.tsx`
- [ ] `src/pages/TeamPage.tsx`
- [ ] `src/pages/TraceabilityPage.tsx`
- [ ] `src/pages/UxDesignerPage.tsx`

### A.2 Test files (62)

- [ ] `src/compliance-tests/complianceBadge.test.tsx`
- [ ] `src/compliance-tests/complianceResponsive.test.tsx`
- [ ] `src/compliance-tests/complianceStates.test.tsx`
- [ ] `src/components/AgentImprovementTrendsPanel.test.tsx`
- [ ] `src/components/AgentManagementPanel.test.tsx`
- [ ] `src/components/AgentSkillsPanel.test.tsx`
- [ ] `src/components/AgentTreeNode.test.tsx`
- [ ] `src/components/AppShell.test.tsx`
- [ ] `src/components/FocusManagement.test.tsx`
- [ ] `src/components/ProfileBadge.test.tsx`
- [ ] `src/components/ProfileProgressPanel.test.tsx`
- [ ] `src/components/ProfileProgressSwitcher.test.tsx`
- [ ] `src/components/ProfileScopeNotice.test.tsx`
- [ ] `src/components/ScopeActivationApproval.test.tsx`
- [ ] `src/components/ScopeAllocationEditor.test.tsx`
- [ ] `src/components/ScopeAllocationProposals.test.tsx`
- [ ] `src/components/ScopeChangeRequestsPanel.test.tsx`
- [ ] `src/components/ScopeProfileCloneDialog.test.tsx`
- [ ] `src/components/ScopeProfileEditor.test.tsx`
- [ ] `src/components/ScopeProfileTimeline.test.tsx`
- [ ] `src/components/ScopeQuotaSummary.test.tsx`
- [ ] `src/components/ui/StoryRow.test.tsx`
- [ ] `src/lib/activeProfile.test.tsx`
- [ ] `src/lib/agentImprovementTrends.test.ts`
- [ ] `src/lib/agentRegistry.test.ts`
- [ ] `src/lib/agentSelfImprovement.test.ts`
- [ ] `src/lib/agentSkills.test.tsx`
- [ ] `src/lib/agents.test.ts`
- [ ] `src/lib/helios.test.ts`
- [ ] `src/lib/oracle.test.ts`
- [ ] `src/lib/profile.test.ts`
- [ ] `src/lib/profileLabels.test.ts`
- [ ] `src/lib/profileScope.test.ts`
- [ ] `src/lib/scopeQuota.test.ts`
- [ ] `src/lib/stories.test.ts`
- [ ] `src/mocks/handlers.test.ts`
- [ ] `src/pages/AgentDetail.test.tsx`
- [ ] `src/pages/Agents.test.tsx`
- [ ] `src/pages/BacklogPage.test.tsx`
- [ ] `src/pages/BlogScriptPage.test.tsx`
- [ ] `src/pages/BurndownPage.test.tsx`
- [ ] `src/pages/CodeAnalystPage.test.tsx`
- [ ] `src/pages/CreateStoryPage.test.tsx`
- [ ] `src/pages/DashboardPage.test.tsx`
- [ ] `src/pages/Epics.test.tsx`
- [ ] `src/pages/FeaturesPage.test.tsx`
- [ ] `src/pages/ImprovementsPage.test.tsx`
- [ ] `src/pages/MarketingPage.test.tsx`
- [ ] `src/pages/OraclePage.test.tsx`
- [ ] `src/pages/POBacklog.test.tsx`
- [ ] `src/pages/PageEnhancementPage.test.tsx`
- [ ] `src/pages/PoOverviewPage.test.tsx`
- [ ] `src/pages/QualityAnalystPage.test.tsx`
- [ ] `src/pages/RoadmapPage.test.tsx`
- [ ] `src/pages/StoriesGroomingPage.test.tsx`
- [ ] `src/pages/StoryDetailPage.test.tsx`
- [ ] `src/pages/TeamPage.test.tsx`
- [ ] `src/pages/TraceabilityPage.test.tsx`
- [ ] `src/pages/UxDesignerPage.test.tsx`
- [ ] `src/pages/WorkStoriesPage.test.tsx`
- [ ] `src/pages/YouTubeScriptPage.test.tsx`
- [ ] `src/test/landmarks.test.tsx`

## Verification commands

```bash
cd ~/code/vimalmenon.com/web
# re-run the inventory scan
grep -RIn --exclude='*.test.*' --exclude='*.spec.*' -E '\b(profile|profiles|Profile|Profiles)\b' apps/admin/src
# focused gates for a docs-only change
npx tsc -p apps/admin/tsconfig.json --noEmit
npx oxlint@1.96.0 apps/admin/src
node scripts/responsive-lint.mjs
```
