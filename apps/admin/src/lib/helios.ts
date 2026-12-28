import { fetchAuthSession } from 'aws-amplify/auth';
import { unwrapListResponse } from './api';
import { DEFAULT_STORY_PROFILE, STORY_STATE } from './po';
import type { ViewState } from './types';

/**
 * The backend, reached same-origin. nginx proxies /admin-api/ to Hestia (see
 * nginx.conf.template). Hestia verifies the Cognito bearer token server-side and
 * checks admin-group membership, so the access token must be sent with every
 * request — a missing/invalid token is rejected with 401.
 */
export const API_BASE = 'https://hestia.completeautomate.com';

/**
 * The Sophia RAG service, reached same-origin. nginx proxies /ask-api/ to
 * Sophia (see nginx.conf.template), forwarding only the Cognito bearer token —
 * Sophia has no API key of its own.
 */
export const SOPHIA_BASE = 'https://hestia.completeautomate.com';

export function withProfileQuery(url: string, profile?: string | null): string {
  const selected = profile?.trim();
  if (!selected) return url;
  return `${url}${url.includes('?') ? '&' : '?'}profile=${encodeURIComponent(selected)}`;
}

/**
 * Generate a per-request correlation ID so a failing request can be traced
 * from the browser through every downstream hop (Hestia → Clio/Mnemosyne/
 * Pythia/…). The backend echoes it and logs it at each hop under
 * `correlation_id`.
 */
function newCorrelationId(): string {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  // Non-secure contexts (plain-http dev) lack randomUUID — fall back to a v4 UUID.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Build headers for a Hestia request, including the Cognito access token as a
 * Bearer credential and a per-request X-Correlation-ID for end-to-end tracing.
 */
export async function apiHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Correlation-ID': newCorrelationId(),
  };
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.accessToken?.toString();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {
    // No token — the backend will reject with 401.
  }
  if (extra) Object.assign(headers, extra);
  return headers;
}

export interface SophiaSource {
  id: string;
  title: string;
}

export interface SophiaAction {
  type: string;
  target: string;
}

/**
 * Ask Sophia a question about the Complete Automate architecture. Returns the
 * grounded answer plus the sources it was cited from, plus any runnable actions
 * Sophia suggests. Throws on a non-ok response so callers can surface an error
 * state.
 */
export async function askSophia(
  question: string,
  history: { question: string; answer: string }[] = [],
  conversationId?: string
): Promise<{
  answer: string;
  sources: SophiaSource[];
  actions: SophiaAction[];
  conversation_id?: string;
}> {
  const resp = await fetch(`${SOPHIA_BASE}/ask`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      question,
      history,
      conversation_id: conversationId,
    }),
  });
  if (!resp.ok) {
    throw new Error(`Sophia request failed: ${resp.status}`);
  }
  return (await resp.json()) as {
    answer: string;
    sources: SophiaSource[];
    actions: SophiaAction[];
    conversation_id?: string;
  };
}

/** One turn in a Sophia conversation. */
export interface ConversationTurn {
  id: string;
  conversation_id: string;
  question: string;
  answer: string;
  sources: SophiaSource[];
  created_at: string;
}

/** A Sophia conversation summary (grouped turns). */
export interface ConversationSummary {
  conversation_id: string;
  title: string;
  turn_count: number;
  created_at: string;
  updated_at: string;
}

/** List Sophia conversations (newest first). */
export async function getConversations(): Promise<ConversationSummary[]> {
  const resp = await fetch(`${SOPHIA_BASE}/ask/conversations`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Conversations failed: ${resp.status}`);
  return ((await resp.json()) as { conversations: ConversationSummary[] }).conversations;
}

/** Fetch all turns of one conversation (oldest first). */
export async function getConversation(conversationId: string): Promise<ConversationTurn[]> {
  const resp = await fetch(
    `${SOPHIA_BASE}/ask/conversations/${encodeURIComponent(conversationId)}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Conversation failed: ${resp.status}`);
  return ((await resp.json()) as { turns: ConversationTurn[] }).turns;
}

/**
 * Ask Sophia about cluster logs — queries Loki and summarizes. Admin-only on
 * the backend, so it sends the Cognito bearer token via apiHeaders().
 */
export async function askSophiaLogs(
  question: string
): Promise<{ answer: string; sources: SophiaSource[]; actions: SophiaAction[] }> {
  const resp = await fetch(`${SOPHIA_BASE}/ask-logs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) {
    throw new Error(`Sophia logs request failed: ${resp.status}`);
  }
  return (await resp.json()) as {
    answer: string;
    sources: SophiaSource[];
    actions: SophiaAction[];
  };
}

/** A persisted Sophia chat thread. */
export interface Thread {
  id: string;
  question: string;
  answer: string;
  sources: SophiaSource[];
  created_at: string;
}

export async function getThreads(query?: string): Promise<Thread[]> {
  const params = query ? `?q=${encodeURIComponent(query)}` : '';
  const resp = await fetch(`${SOPHIA_BASE}/ask/threads${params}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Threads failed: ${resp.status}`);
  return ((await resp.json()) as { threads: Thread[] }).threads;
}

export type AgentType = 'homelab' | 'macbook' | 'other';

export interface BacklogItem {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
  assignee: string | null;
  parent: string | null;
  url: string | null;
  description?: string | null;
  created_at?: string | null;
  created_by?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  picked_at?: string | null;
  finished_at?: string | null;
  grooming_started_at?: string | null;
  grooming_completed_at?: string | null;
  acceptance_criteria?: string | null;
  labels: string[];
  sort_order?: number | null;
  deletable?: boolean;
  picked_by_agent?: AgentType | null;
  finished_by_agent?: AgentType | null;
}

export interface Issue extends BacklogItem {
  grooming_started_at?: string | null;
  grooming_completed_at?: string | null;
}

export interface MainStoryChild {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
  labels?: string[];
}

export interface MainStoryGroup {
  identifier: string;
  title: string;
  children: MainStoryChild[];
  started: boolean;
  total_children: number;
  done_children: number;
}

export interface RankingFactors {
  ux?: boolean;
  focus_match?: boolean;
  started_main_story?: boolean;
  ready?: boolean;
  profile?: string | null;
  allocation_weight?: number | null;
  age_days?: number | null;
}

export interface NextSuggestion {
  identifier: string;
  title: string;
  priority: number | null;
  epic: string | null;
  agent?: AgentType | null;
  factors?: RankingFactors | null;
}

export interface SuggestNextResult {
  recommendation: string;
  backlog: NextSuggestion[];
  focus_mapped: boolean;
  backlog_truncated?: boolean;
  total_available?: number;
  computed_at?: string | null;
  stale?: boolean;
  pick_reason?: string | null;
  allocation_weighted?: boolean;
  ready_only?: boolean;
  sequencing_conflict?: boolean;
}

export interface InProgressItem {
  identifier: string;
  title: string;
  state?: string | null;
  priority?: number | null;
  parent?: string | null;
  url?: string | null;
  agent?: AgentType | null;
  created_at?: string | null;
  started_at?: string | null;
  grooming_started_at?: string | null;
  grooming_completed_at?: string | null;
}

export interface InProgressResponse {
  items: InProgressItem[];
  computed_at?: string | null;
  stale?: boolean;
}

export interface RecentActivityItem {
  identifier: string;
  title: string;
  state?: string | null;
  priority?: number | null;
  picked_at: string | null;
  finished_at: string | null;
  picked_by_agent?: AgentType | null;
  finished_by_agent?: AgentType | null;
  agent?: AgentType | null;
  event?: string | null;
  url?: string | null;
}

export type WipAgingSort = 'needs_attention' | 'age' | 'state';

export interface WipAgingItem {
  identifier: string;
  title: string;
  state: string;
  priority: number | null;
  url: string | null;
  agent: string | null;
  state_since: string | null;
  state_since_source: string | null;
  age_hours: number | null;
  age_days: number | null;
  threshold_hours: number;
  needs_attention: boolean;
}

export interface WipAgingSummary {
  total: number;
  in_progress: number;
  blocked: number;
  needs_attention: number;
  oldest_age_hours: number | null;
}

export interface WipAgingResponse {
  generated_at: string;
  thresholds: { in_progress_hours: number; blocked_hours: number };
  sort: WipAgingSort;
  items: WipAgingItem[];
  summary: WipAgingSummary;
}

export interface CaptureSourceStatus {
  source: string;
  last_run: string | null;
  last_success: string | null;
  items_captured: number;
  failures: number;
  status: string;
}

export interface UxSuggestion {
  id: string;
  title: string;
  description: string;
  priority: number;
  source: string;
  created_at: string;
  status: string;
  created_identifier?: string | null;
  profile?: string;
  screen?: string;
  viewport?: string;
  severity?: string;
  evidence_screenshot_ids?: string[];
  component?: string;
  standard?: string;
  reason?: string | null;
  updated_at?: string;
  created_url?: string | null;
  accepted_by?: string | null;
  accepted_at?: string | null;
  dismissed_by?: string | null;
  dismissed_at?: string | null;
}

export interface UxViewportSpec {
  name: string;
  width: number;
  height: number;
}

export interface UxScreenCoverage {
  screen: string;
  screen_id?: string;
  scene?: string;
  source_url?: string | null;
  viewports: Record<string, boolean>;
  missing_viewports?: string[];
  captures?: Record<string, Record<string, unknown>>;
}

export interface UxCoverageResponse {
  profile: string;
  viewports: UxViewportSpec[];
  viewport_names: string[];
  screens: UxScreenCoverage[];
  total_screens: number;
  total_viewports: number;
  total_cells: number;
  captured_cells: number;
  missing_cells: number;
  coverage_pct: number;
  missing_by_viewport?: Record<string, string[]>;
  captured_by_viewport?: Record<string, number>;
  missing_viewports?: Array<Record<string, unknown>>;
  complete?: boolean;
}

export interface UxSuggestionCreateResult {
  identifier: string;
  url: string | null;
  suggestion_id: string;
}

/** Read the persisted In-Progress story snapshot (no Linear/LLM recompute). */
export async function getInProgress(): Promise<InProgressResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/in-progress`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`In-progress request failed: ${resp.status}`);
  return (await resp.json()) as InProgressResponse;
}

export async function getRecentActivity(
  limit = 10,
  profile?: string | null
): Promise<RecentActivityItem[]> {
  const resp = await fetch(
    withProfileQuery(
      `${SOPHIA_BASE}/po/recent-activity?limit=${encodeURIComponent(String(limit))}`,
      profile
    ),
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Recent activity failed: ${resp.status}`);
  return unwrapListResponse<RecentActivityItem>(await resp.json());
}

export async function getWipAging(params?: {
  inProgressHours?: number;
  blockedHours?: number;
  sort?: WipAgingSort;
  profile?: string | null;
}): Promise<WipAgingResponse> {
  const search = new URLSearchParams();
  if (params?.inProgressHours !== undefined)
    search.set('in_progress_hours', String(params.inProgressHours));
  if (params?.blockedHours !== undefined) search.set('blocked_hours', String(params.blockedHours));
  if (params?.sort !== undefined) search.set('sort', params.sort);
  const query = search.size ? `?${search}` : '';
  const resp = await fetch(
    withProfileQuery(`${SOPHIA_BASE}/po/wip-aging${query}`, params?.profile),
    {
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    const body: unknown = await resp.json().catch(() => null);
    const detail =
      body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : null;
    throw new Error(detail || `WIP aging failed: ${resp.status}`);
  }
  return (await resp.json()) as WipAgingResponse;
}

export interface GovernanceDriftItem {
  kind: 'added' | 'removed' | 'changed';
  story_id: string;
  field: string | null;
  old_value: unknown;
  new_value: unknown;
  timestamp: string;
  audit_ref: string | null;
}

export interface GovernanceDriftResponse {
  has_snapshot: boolean;
  snapshot_id: string | null;
  snapshot_created_at: string | null;
  items: GovernanceDriftItem[];
}

export interface GovernanceSnapshotResponse {
  id: string;
  created_at: string;
  story_count: number;
}

export async function getGovernanceDrift(): Promise<GovernanceDriftResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/governance/drift`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Governance drift failed: ${resp.status}`);
  return (await resp.json()) as GovernanceDriftResponse;
}

export async function takeGovernanceSnapshot(): Promise<GovernanceSnapshotResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/governance/snapshot`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Governance snapshot failed: ${resp.status}`);
  return (await resp.json()) as GovernanceSnapshotResponse;
}

export interface AuditEntry {
  id: string;
  story_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  actor: string;
  source: string;
  created_at: string;
}

export interface GetAuditEntriesOptions {
  story_id?: string;
  actor?: string;
  limit?: number;
}

/** Fetch governance audit entries for priority/epic/state changes. */
export async function getAuditEntries(
  identifier: string,
  options: GetAuditEntriesOptions = {}
): Promise<AuditEntry[]> {
  const params = new URLSearchParams();
  if (options.story_id) params.set('story_id', options.story_id);
  if (options.actor) params.set('actor', options.actor);
  if (options.limit !== undefined) params.set('limit', String(options.limit));
  const query = params.toString() ? `?${params.toString()}` : '';
  const resp = await fetch(
    `${API_BASE}/api/v1/issues/${encodeURIComponent(identifier)}/audit${query}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Audit entries fetch failed: ${resp.status}`);
  const data = await resp.json();
  return unwrapListResponse<AuditEntry>(data);
}

export interface GetBacklogOptions {
  profile?: string | null;
}

/** Read the Linear COM backlog via Sophia's /po/backlog (admin-gated). */
export async function getBacklog(
  filter?: string | GetBacklogOptions | null
): Promise<BacklogItem[]> {
  const profile = (typeof filter === 'string' ? filter : filter?.profile)?.trim();
  const query = profile && profile !== 'all' ? `?profile=${encodeURIComponent(profile)}` : '';
  const resp = await fetch(`${SOPHIA_BASE}/po/backlog${query}`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Backlog request failed: ${resp.status}`);
  return unwrapListResponse<BacklogItem>(await resp.json());
}

export async function getMainStories(): Promise<MainStoryGroup[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/backlog`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Backlog request failed: ${resp.status}`);
  const data = (await resp.json()) as { main_stories?: MainStoryGroup[] };
  return data.main_stories ?? [];
}

export interface GroomingStatusSummary {
  promoted: number;
  flagged: number;
  split: number;
  computed_at?: string | null;
  [key: string]: unknown;
}

export interface GroomingStatusListResponse {
  items: GroomingStatusSummary[];
}

function normalizeGroomingStatus(raw: unknown): GroomingStatusSummary | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const record = raw as Record<string, unknown>;
  const splitRaw = record.split;
  const split =
    typeof splitRaw === 'number'
      ? splitRaw
      : splitRaw && typeof splitRaw === 'object'
        ? Number(
            (splitRaw as Record<string, unknown>).split ??
              (splitRaw as Record<string, unknown>).count ??
              (splitRaw as Record<string, unknown>).split_count ??
              0
          )
        : 0;
  return {
    ...record,
    promoted: Number(record.promoted ?? 0) || 0,
    flagged: Number(record.flagged ?? 0) || 0,
    split: Number.isFinite(split) ? split : 0,
  };
}

/** Fetch all grooming pass summaries, unwrapping FastAPI's *ListResponse items. */
export async function getGroomingStatusList(
  profile?: string | null
): Promise<GroomingStatusSummary[]> {
  const resp = await fetch(withProfileQuery(`${SOPHIA_BASE}/po/grooming/status`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Grooming status failed: ${resp.status}`);
  const payload: unknown = await resp.json();
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    if (!Array.isArray(record.items) && !Array.isArray(payload)) {
      const single = normalizeGroomingStatus(payload);
      return single ? [single] : [];
    }
  }
  return unwrapListResponse<unknown>(payload)
    .map(normalizeGroomingStatus)
    .filter((item): item is GroomingStatusSummary => item !== null);
}

/** Fetch the latest grooming pass summary, unwrapping the FastAPI ListResponse wrapper. */
export async function getGroomingStatus(
  profile?: string | null
): Promise<GroomingStatusSummary | null> {
  const items = await getGroomingStatusList(profile);
  return items[0] ?? null;
}

export async function getCaptureStatus(): Promise<CaptureSourceStatus[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/capture-status`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Capture status failed: ${resp.status}`);
  return unwrapListResponse<CaptureSourceStatus>(await resp.json());
}

export async function getUxCoverage(profile?: string | null): Promise<UxCoverageResponse> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/ux/coverage`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    const body: unknown = await resp.json().catch(() => null);
    const detail =
      body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : null;
    throw new Error(detail || `UX coverage failed: ${resp.status}`);
  }
  return (await resp.json()) as UxCoverageResponse;
}

export async function listUxSuggestionsForProfile(
  profile?: string | null,
  status = 'all'
): Promise<UxSuggestion[]> {
  const resp = await fetch(
    withProfileQuery(
      `${API_BASE}/api/v1/ux/suggest-stories?status=${encodeURIComponent(status)}`,
      profile
    ),
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`UX suggestions failed: ${resp.status}`);
  return unwrapListResponse<UxSuggestion>(await resp.json());
}

export async function getUxSuggestions(limit = 5): Promise<UxSuggestion[]> {
  const resp = await fetch(
    `${SOPHIA_BASE}/po/ux-suggestions?limit=${encodeURIComponent(String(limit))}`,
    {
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`UX suggestions failed: ${resp.status}`);
  return unwrapListResponse<UxSuggestion>(await resp.json());
}

export async function createStoryFromUxSuggestion(id: string): Promise<UxSuggestionCreateResult> {
  const resp = await fetch(
    `${SOPHIA_BASE}/po/ux-suggestions/${encodeURIComponent(id)}/create-story`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) {
    const body: unknown = await resp.json().catch(() => null);
    const detail =
      body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : null;
    throw new Error(detail || `Create story failed: ${resp.status}`);
  }
  return (await resp.json()) as UxSuggestionCreateResult;
}

export interface StoryFeatureRollupItem {
  feature: string;
  done: number;
  total: number;
}

export interface StoryFeaturesRollup {
  features: StoryFeatureRollupItem[];
  unclassified: StoryFeatureRollupItem;
  total_stories: number;
  done_stories: number;
  classified: number;
  unclassified_count: number;
  computed_at?: string;
  stale_after_minutes?: number;
}

/** Read the per-feature done/total rollup from the backend classifier. */
export async function getStoryFeaturesRollup(
  profile?: string | null
): Promise<StoryFeaturesRollup> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/story-features/rollup`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Rollup request failed: ${resp.status}`);
  return (await resp.json()) as StoryFeaturesRollup;
}

export interface StoryFeatureStory {
  identifier: string;
  title: string;
  state: string;
  parent: string | null;
}

export interface StoryFeatureStoriesResponse {
  items: StoryFeatureStory[];
}

/** Read the contributing stories for one feature (drill-down). */
export async function getStoryFeatureStories(
  feature: string,
  profile?: string | null
): Promise<StoryFeatureStory[]> {
  const resp = await fetch(
    withProfileQuery(
      `${API_BASE}/api/v1/story-features/${encodeURIComponent(feature)}/stories`,
      profile
    ),
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Feature stories request failed: ${resp.status}`);
  return unwrapListResponse<StoryFeatureStory>(await resp.json());
}

/** A story grouped under an epic in the product roadmap. */
export interface RoadmapStory {
  identifier: string;
  title: string;
  priority: number | null;
  state: string | null;
  labels: string[];
  description: string | null;
}

/** One epic in the roadmap, with its stories. */
export interface RoadmapEpic {
  identifier: string;
  title: string;
  stories: RoadmapStory[];
}

/** The structured roadmap: epics → stories, plus unparented stories. */
export interface Roadmap {
  epics: RoadmapEpic[];
  orphans: RoadmapStory[];
}

/** A dependency attached to a traceability story. */
export interface DependencyLink {
  identifier: string;
  title: string | null;
  cross_epic: boolean;
}

/** A story in the epic-to-story traceability view. */
export interface TraceabilityStory {
  identifier: string;
  title: string;
  priority: number | null;
  state: string | null;
  labels: string[];
  dependencies: DependencyLink[];
}

/** One epic in the traceability view, with its stories. */
export interface TraceabilityEpic {
  identifier: string;
  title: string;
  stories: TraceabilityStory[];
}

/** A dependency edge between two stories. */
export interface DependencyEdge {
  source: string;
  target: string;
  cross_epic: boolean;
}

/** An epic consuming shared infrastructure. */
export interface SharedDependencyConsumer {
  identifier: string;
  title: string | null;
}

/** A shared infrastructure dependency and its consuming epics. */
export interface SharedDependency {
  name: string;
  consumers: SharedDependencyConsumer[];
  status: string | null;
}

/** The structured story-to-epic and dependency traceability view. */
export interface Traceability {
  epics: TraceabilityEpic[];
  orphans: TraceabilityStory[];
  dependencies: DependencyEdge[];
  shared_dependencies: SharedDependency[];
}

/** Read epic-to-story traceability from Sophia's /po/traceability. */
export async function getTraceability(): Promise<Traceability> {
  const resp = await fetch(`${SOPHIA_BASE}/po/traceability`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Traceability failed: ${resp.status}`);
  return (await resp.json()) as Traceability;
}

/** Read the product roadmap (epics → stories) from Sophia's /po/roadmap. */
export async function getRoadmap(profile?: string | null): Promise<Roadmap> {
  const resp = await fetch(withProfileQuery(`${SOPHIA_BASE}/po/roadmap`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Roadmap failed: ${resp.status}`);
  return (await resp.json()) as Roadmap;
}

/** Rebuild the roadmap and persist it to the wiki's product-roadmap article. */
export async function syncRoadmap(profile?: string | null): Promise<Roadmap> {
  const resp = await fetch(withProfileQuery(`${SOPHIA_BASE}/po/roadmap/sync`, profile), {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Roadmap sync failed: ${resp.status}`);
  return (await resp.json()) as Roadmap;
}

export interface CoverageGapItem {
  identifier: string;
  title: string;
  state?: string | null;
  priority?: number | null;
  url?: string | null;
  detail?: string | null;
}

export interface CoverageEpicOption {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
}

export interface CoverageGapsSummary {
  orphans: number;
  empty_epics: number;
  stale_epics?: number;
  epics_missing_ac: number;
  total: number;
}

export interface CoverageGaps {
  orphans: CoverageGapItem[];
  empty_epics: CoverageGapItem[];
  stale_epics?: CoverageGapItem[];
  epics_missing_ac: CoverageGapItem[];
  epics?: CoverageEpicOption[];
  summary: CoverageGapsSummary;
}

export interface AssignStoryToEpicResponse {
  identifier: string;
  epic_identifier: string;
}

export interface ReadinessChecklistItem {
  key: string;
  label: string;
  passed: boolean;
  reason: string;
}

export interface ReadinessStory {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
  missing_sections: string[];
  parent: string | null;
  epic_linked: boolean;
  ready: boolean;
  url: string | null;
  checklist?: ReadinessChecklistItem[];
}

export interface ReadinessSummary {
  total: number;
  ready: number;
  needs_work: number;
}

export interface Readiness {
  stories: ReadinessStory[];
  summary: ReadinessSummary;
}

export interface StoryStructureCompliance {
  total: number;
  missing_acceptance_criteria: number;
  unparented: number;
}

/** Read backlog-health readiness (template completeness + epic linkage). */
export async function getReadiness(): Promise<Readiness> {
  const resp = await fetch(`${SOPHIA_BASE}/po/readiness`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Readiness failed: ${resp.status}`);
  return (await resp.json()) as Readiness;
}

/** Read epic coverage gaps (orphans, empty/stale epics, epics missing AC) from /po/coverage-gaps. */
export async function getCoverageGaps(): Promise<CoverageGaps> {
  const resp = await fetch(`${SOPHIA_BASE}/po/coverage-gaps`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Coverage gaps failed: ${resp.status}`);
  return (await resp.json()) as CoverageGaps;
}

/** Assign an active orphan story to a recognized top-level epic. */
export async function assignStoryToEpic(
  identifier: string,
  epicIdentifier: string
): Promise<AssignStoryToEpicResponse> {
  const resp = await fetch(
    `${SOPHIA_BASE}/po/stories/${encodeURIComponent(identifier)}/assign-epic`,
    {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify({ epic_identifier: epicIdentifier }),
    }
  );
  if (!resp.ok) {
    let detail = '';
    try {
      const body: unknown = await resp.json();
      if (body && typeof body === 'object' && 'detail' in body) {
        const value = (body as { detail?: unknown }).detail;
        if (typeof value === 'string') detail = value.trim();
      }
    } catch {
      // Ignore unparseable error bodies and fall back to the status message.
    }
    throw new Error(detail || `Assign epic failed: ${resp.status}`);
  }
  return (await resp.json()) as AssignStoryToEpicResponse;
}

/** Read story-structure compliance counters (fail-soft: 'unknown' on non-200/network error). */
export async function getStoryStructureCompliance(): Promise<StoryStructureCompliance | 'unknown'> {
  try {
    const resp = await fetch(`${SOPHIA_BASE}/po/story-structure/compliance`, {
      headers: await apiHeaders(),
    });
    if (!resp.ok) return 'unknown';
    return (await resp.json()) as StoryStructureCompliance;
  } catch {
    return 'unknown';
  }
}

export interface BurndownPoint {
  date: string;
  remaining: number;
  ideal: number;
  created: number;
  finished: number;
}

export interface Burndown {
  start: string | null;
  end: string | null;
  total: number;
  remaining: number;
  completed: number;
  points: BurndownPoint[];
  empty: boolean;
  projected_days_to_finish?: number | null;
  projected_finish_date?: string | null;
  rate_basis?: string | null;
}

/** Read the sprint burn-down (remaining vs ideal per day) from /po/burndown. */
export async function getBurndown(window?: { start?: string }): Promise<Burndown> {
  const query = window?.start ? `?start=${encodeURIComponent(window.start)}` : '';
  const resp = await fetch(`${SOPHIA_BASE}/po/burndown${query}`, { headers: await apiHeaders() });
  if (!resp.ok) {
    const body: unknown = await resp.json().catch(() => null);
    const detail =
      body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : null;
    throw new Error(detail?.trim() ? detail : `Burndown failed: ${resp.status}`);
  }
  return (await resp.json()) as Burndown;
}

export type QARole = 'product-owner' | 'oracle' | 'ux-designer';

export interface QAQuestion {
  id: string;
  role: string;
  question: string;
  answer: string;
  status: string;
  author: string;
  created_at: string;
  answered_at: string | null;
}

/** List Q&A questions (GET /qa wraps results in `items`). */
export async function listQuestions(): Promise<QAQuestion[]> {
  const resp = await fetch(`${SOPHIA_BASE}/qa`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`QA list failed: ${resp.status}`);
  return unwrapListResponse<QAQuestion>(await resp.json());
}

/** Post a new Q&A question to one of the three agents. */
export async function createQuestion(role: QARole, question: string): Promise<QAQuestion> {
  const resp = await fetch(`${SOPHIA_BASE}/qa`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ role, question }),
  });
  if (!resp.ok) throw new Error(`QA create failed: ${resp.status}`);
  return (await resp.json()) as QAQuestion;
}

/** Answer a Q&A question (marks it answered). */
export async function answerQuestion(id: string, answer: string): Promise<QAQuestion> {
  const resp = await fetch(`${SOPHIA_BASE}/qa/${id}/answer`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ answer }),
  });
  if (!resp.ok) throw new Error(`QA answer failed: ${resp.status}`);
  return (await resp.json()) as QAQuestion;
}

/** The PO focus area — which app/feature to target next. */
export interface FocusSuggestion {
  focus: string;
  reasoning: string;
}

/** Read the current PO focus area (null when unset). */
export async function getFocus(): Promise<string | null> {
  const resp = await fetch(`${SOPHIA_BASE}/po/focus`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Focus failed: ${resp.status}`);
  return ((await resp.json()) as { focus: string | null }).focus;
}

/** Set the PO focus area (which app/feature to target next). */
export async function setFocus(focus: string): Promise<string | null> {
  const resp = await fetch(`${SOPHIA_BASE}/po/focus`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ focus }),
  });
  if (!resp.ok) throw new Error(`Focus set failed: ${resp.status}`);
  return ((await resp.json()) as { focus: string | null }).focus;
}

/** Ask the AI product owner to propose the next focus area. */
export async function suggestFocus(): Promise<FocusSuggestion> {
  const resp = await fetch(`${SOPHIA_BASE}/po/focus/suggest`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Focus suggest failed: ${resp.status}`);
  return (await resp.json()) as FocusSuggestion;
}

/** Ask the AI product owner which story to pick up next. */
export async function suggestNext(): Promise<SuggestNextResult> {
  const resp = await fetch(`${SOPHIA_BASE}/po/suggest-next`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Suggest-next failed: ${resp.status}`);
  return (await resp.json()) as SuggestNextResult;
}

/** Ask the AI product owner to propose improvements (propose-only). */
export interface ImprovementItem {
  title: string;
  description: string;
  priority: number | null;
}

export async function suggestImprovements(): Promise<{ improvements: ImprovementItem[] }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/suggest-improvements`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Suggest-improvements failed: ${resp.status}`);
  return (await resp.json()) as { improvements: ImprovementItem[] };
}

export interface PoDigest {
  next: string;
  improvements: string;
  drift: string;
}

export async function getPoDigest(): Promise<PoDigest> {
  const resp = await fetch(`${SOPHIA_BASE}/po/digest`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`PO digest failed: ${resp.status}`);
  return (await resp.json()) as PoDigest;
}

export interface StoryTemplateHistoryEntry {
  version: number;
  version_id: string;
  name: string;
  description: string;
  content: string;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface StoryTemplate extends StoryTemplateHistoryEntry {
  id: string;
  history?: StoryTemplateHistoryEntry[];
  created_by?: string | null;
}

export interface StoryTemplateListResponse {
  items: StoryTemplate[];
  total: number;
}

export interface StoryTemplateVersionSnapshot extends StoryTemplateHistoryEntry {
  is_current: boolean;
}

export interface StoryTemplateVersionsResponse {
  template_id: string;
  current_version: number;
  current_version_id: string;
  items: StoryTemplateVersionSnapshot[];
}

export interface StoryTemplateUsage {
  id: string;
  uses: number;
  field_edit_counts: Record<string, number>;
  total_field_edits: number;
  last_used_at?: string | null;
  last_edited_at?: string | null;
  updated_at?: string | null;
}

export interface StoryTemplateAnalyticsEntry extends Omit<StoryTemplateUsage, 'updated_at'> {
  name: string;
  description: string;
  version: number;
  version_id: string;
  most_edited_fields: { field: string; count: number }[];
}

export interface StoryTemplateAnalyticsResponse {
  items: StoryTemplateAnalyticsEntry[];
  total: number;
  totals: { templates: number; uses: number; total_field_edits: number };
  generated_at?: string | null;
}

async function storyTemplateRequest<T>(path: string, body?: object): Promise<T> {
  const method = body ? 'POST' : 'GET';
  const resp = await fetch(`${API_BASE}/api/v1/story-templates${path}`, {
    method,
    headers: await apiHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!resp.ok) throw new Error(`Story templates ${method} ${path || '/'} failed: ${resp.status}`);
  return (await resp.json()) as T;
}

export function getStoryTemplates(): Promise<StoryTemplateListResponse> {
  return storyTemplateRequest('');
}

export function getStoryTemplateAnalytics(
  templateId?: string
): Promise<StoryTemplateAnalyticsResponse | StoryTemplateAnalyticsEntry> {
  return storyTemplateRequest(
    templateId ? `/${encodeURIComponent(templateId)}/analytics` : '/analytics'
  );
}

export function getStoryTemplateVersions(
  templateId: string
): Promise<StoryTemplateVersionsResponse> {
  return storyTemplateRequest(`/${encodeURIComponent(templateId)}/versions`);
}

export function recordStoryTemplateUse(
  templateId: string,
  source = 'suggested_story',
  count = 1
): Promise<StoryTemplateUsage> {
  return storyTemplateRequest(`/${encodeURIComponent(templateId)}/usage`, { source, count });
}

export function recordStoryTemplateEdits(
  templateId: string,
  fields: string[],
  source = 'draft_edit'
): Promise<StoryTemplateUsage> {
  return storyTemplateRequest(`/${encodeURIComponent(templateId)}/edits`, { fields, source });
}

interface StoryTemplateMetadata {
  template_id?: string | null;
  template_version?: number | null;
  template_version_id?: string | null;
}

/** Ask the AI product owner to propose a single new roadmap story. */
export interface StoryDraft extends StoryTemplateMetadata {
  title: string;
  description: string;
  priority: number | null;
}

export async function suggestStory(templateId?: string): Promise<StoryDraft> {
  const query = templateId ? `?template_id=${encodeURIComponent(templateId)}` : '';
  const resp = await fetch(`${SOPHIA_BASE}/po/suggest-story${query}`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Suggest-story failed: ${resp.status}`);
  return (await resp.json()) as StoryDraft;
}

/** Create a Linear story from an approved suggestion. */
export async function createStory(
  title: string,
  description = '',
  priority?: number,
  acceptanceCriteria = '',
  profile = DEFAULT_STORY_PROFILE,
  labels: string[] = []
): Promise<{ identifier: string; url: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/create-story`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      title,
      description,
      priority,
      acceptance_criteria: acceptanceCriteria,
      profile,
      labels,
    }),
  });
  if (!resp.ok) throw new Error(`Create-story failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; url: string | null };
}

/** Input for the manual story-intake form on the Backlog page. */
export interface IntakeStoryInput {
  title: string;
  description: string;
  acceptanceCriteria?: string;
  priority: number | null;
  parent: string | null;
  state: string | null;
  profile?: string;
  labels?: string[];
}

/** Create a story via the manual intake form (no LLM) — posts to /po/create-story. */
export async function createStoryIntake({
  acceptanceCriteria = '',
  profile = DEFAULT_STORY_PROFILE,
  labels = [],
  ...input
}: IntakeStoryInput): Promise<{ identifier: string; url: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/create-story`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ ...input, profile, acceptance_criteria: acceptanceCriteria, labels }),
  });
  if (!resp.ok) throw new Error(`Create-story failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; url: string | null };
}

/** A likely-duplicate story match surfaced while authoring a new story. */
export interface DuplicateSuggestion {
  identifier: string;
  title: string;
  state: string;
  priority: number | null;
  url: string | null;
  score: number;
  similarity: number;
  reason: string;
}

/** Check a draft title/description against the backlog for likely duplicates (non-blocking). */
export async function checkDuplicateStories(
  title: string,
  description = ''
): Promise<DuplicateSuggestion[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/duplicates`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ title, description }),
  });
  if (!resp.ok) throw new Error(`Duplicate check failed: ${resp.status}`);
  const data = (await resp.json()) as { suggestions: DuplicateSuggestion[] };
  return data.suggestions ?? [];
}

export interface DuplicateStoryInfo {
  identifier: string;
  title: string;
  state: string;
  priority: number | null;
}

export interface DuplicatePair {
  story_a: DuplicateStoryInfo;
  story_b: DuplicateStoryInfo;
  similarity: number;
  shared_tokens: string[];
}

export interface DuplicateScanResponse {
  pairs: DuplicatePair[];
  clusters: DuplicateStoryInfo[][];
  total_active: number;
  total_duplicates: number;
  error: string | null;
}

/** Scan active backlog stories for duplicate/near-duplicate titles and descriptions. */
export async function scanBacklogDuplicates(): Promise<DuplicateScanResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/duplicates/scan`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Duplicate scan failed: ${resp.status}`);
  return (await resp.json()) as DuplicateScanResponse;
}

/** A story the AI product owner generated from free-form input. */
export interface CreatedStory extends StoryTemplateMetadata {
  identifier: string;
  url: string | null;
  title: string;
  description: string;
  priority: number | null;
}

/** Give free-form input to the AI product owner; it drafts + creates a new story. */
export async function createStoryFromInput(
  input: string,
  profile = DEFAULT_STORY_PROFILE,
  templateId?: string
): Promise<CreatedStory> {
  const resp = await fetch(`${SOPHIA_BASE}/po/create-from-input`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ input, profile, template_id: templateId ?? null }),
  });
  if (!resp.ok) throw new Error(`Create-from-input failed: ${resp.status}`);
  return (await resp.json()) as CreatedStory;
}

/** Apply a product-owner decision: approved creates a story; all are logged to the wiki. */
export async function decide(
  title: string,
  decision: 'approved' | 'denied' | 'postponed',
  description = '',
  priority?: number
): Promise<{ decision: string; title: string; identifier: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/decision`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ title, decision, description, priority }),
  });
  if (!resp.ok) throw new Error(`Decision failed: ${resp.status}`);
  return (await resp.json()) as { decision: string; title: string; identifier: string | null };
}

export async function decideNextStory(
  identifier: string,
  title: string,
  decision: 'pick' | 'later'
): Promise<{ decision: string; title: string; identifier: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/next-story/decision`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifier, title, decision }),
  });
  if (!resp.ok) throw new Error(`Next-story decision failed: ${resp.status}`);
  return (await resp.json()) as { decision: string; title: string; identifier: string | null };
}

/** Hard-delete a backlog story from Linear. */
export async function deleteStory(
  identifier: string
): Promise<{ identifier: string; deleted: boolean }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Story deletion failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; deleted: boolean };
}

/** Move a backlog story to Todo (pick it up now). */
export async function pickStory(
  identifier: string
): Promise<{ identifier: string; state: string }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}/pick`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Story pick failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; state: string };
}

export interface PickMainStoryResult {
  identifier: string;
  branch: string;
  state: string;
  children: string[];
}

/** Pick a main story and its unfinished children under one feature branch. */
export async function pickMainStory(identifier: string): Promise<PickMainStoryResult> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}/pick-main`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Main story pick failed: ${resp.status}`);
  return (await resp.json()) as PickMainStoryResult;
}

/** Mark a backlog story as done (records its completion date server-side). */
export async function completeStory(
  identifier: string
): Promise<{ identifier: string; state: string }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}/complete`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Story completion failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; state: string };
}

export interface QAReviewInput {
  verdict: 'pass' | 'fail';
  findings?: string;
  evidence?: string[];
  agent?: string;
  submission_token?: string;
}

export async function qaReview(
  identifier: string,
  input: QAReviewInput
): Promise<{
  identifier: string;
  state: typeof STORY_STATE.DONE | typeof STORY_STATE.IN_PROGRESS;
  verdict: QAReviewInput['verdict'];
  findings: string;
  evidence: string[];
  reviewed_at: string;
  reviewer: string;
}> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${encodeURIComponent(identifier)}/qa-review`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`QA review failed: ${resp.status}`);
  return await resp.json();
}

/** Set a backlog story's priority (0=None, 1=Urgent, 2=High, 3=Medium, 4=Low). */
export async function updatePriority(
  identifier: string,
  priority: number
): Promise<{ identifier: string; priority: number | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}/priority`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ priority }),
  });
  if (!resp.ok) throw new Error(`Priority update failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; priority: number | null };
}

export interface BulkPriorityStoryResult {
  identifier: string;
  priority?: number | null;
  error?: string | null;
}

export interface BulkPriorityResponse {
  updated: BulkPriorityStoryResult[];
  failed: BulkPriorityStoryResult[];
  priority: number;
  actor?: string;
}

export interface BulkAssignEpicStoryResult {
  identifier: string;
  epic_identifier?: string;
  error?: string | null;
}

export interface BulkAssignEpicResponse {
  updated: BulkAssignEpicStoryResult[];
  failed: BulkAssignEpicStoryResult[];
  epic_identifier: string;
  actor?: string;
}

async function readErrorDetail(resp: Response): Promise<string> {
  let detail = '';
  try {
    const body: unknown = await resp.json();
    if (body && typeof body === 'object' && 'detail' in body) {
      const value = (body as { detail?: unknown }).detail;
      if (typeof value === 'string') detail = value.trim();
    }
  } catch {
    // Ignore unparseable error bodies and fall back to the status message.
  }
  return detail;
}

/** Set priority on many backlog stories in one call (audited per story). */
export async function bulkUpdatePriority(
  identifiers: string[],
  priority: number
): Promise<BulkPriorityResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/stories/bulk-priority`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifiers, priority }),
  });
  if (!resp.ok) {
    const detail = await readErrorDetail(resp);
    throw new Error(detail || `Bulk priority update failed: ${resp.status}`);
  }
  return (await resp.json()) as BulkPriorityResponse;
}

/** Assign many backlog stories to one epic in a single call (audited per story). */
export async function bulkAssignEpic(
  identifiers: string[],
  epicIdentifier: string
): Promise<BulkAssignEpicResponse> {
  const resp = await fetch(`${SOPHIA_BASE}/po/stories/bulk-assign-epic`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifiers, epic_identifier: epicIdentifier }),
  });
  if (!resp.ok) {
    const detail = await readErrorDetail(resp);
    throw new Error(detail || `Bulk assign epic failed: ${resp.status}`);
  }
  return (await resp.json()) as BulkAssignEpicResponse;
}

/** Move a story to just before another story in the persisted order (end if null). */
export async function reorderStory(
  identifier: string,
  beforeIdentifier: string | null
): Promise<{ identifier: string; sort_order: number }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/stories/reorder`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifier, before_identifier: beforeIdentifier }),
  });
  if (!resp.ok) throw new Error(`Story reorder failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; sort_order: number };
}

/** Move a story to a non-terminal workflow state (Pending/Ready/Blocked/...). */
export async function transitionStory(
  identifier: string,
  state: string
): Promise<{ identifier: string; state: string }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${identifier}/transition`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ state }),
  });
  if (!resp.ok) {
    let body: unknown;
    try {
      body = await resp.json();
    } catch {
      body = null;
    }
    const detail =
      body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
        ? body.detail
        : null;
    throw new Error(detail?.trim() ? detail : `Story transition failed: ${resp.status}`);
  }
  return (await resp.json()) as { identifier: string; state: string };
}

export interface PickUpStoryStateAdapter {
  getBacklog: () => BacklogItem[];
  setBacklog: (items: BacklogItem[]) => void;
}

export interface PickUpStoryOptions {
  state?: PickUpStoryStateAdapter;
  /** Test/injection override; defaults to transitionStory. */
  transition?: (
    identifier: string,
    state: string
  ) => Promise<{ identifier: string; state: string }>;
}

export type PickUpStoryResult =
  | { ok: true; identifier: string; state: string }
  | { ok: false; identifier: string; state: 'Todo'; error: string };

export function optimisticPickUpItems(items: BacklogItem[], identifier: string): BacklogItem[] {
  return items.map((item) => (item.identifier === identifier ? { ...item, state: 'Todo' } : item));
}

export async function pickUpStory(
  identifier: string,
  options: PickUpStoryOptions = {}
): Promise<PickUpStoryResult> {
  const adapter = options.state;
  const previous = adapter?.getBacklog() ?? [];
  adapter?.setBacklog(optimisticPickUpItems(previous, identifier));

  const transition = options.transition ?? transitionStory;
  try {
    const response = await transition(identifier, 'Todo');
    const state = response.state || 'Todo';
    if (adapter && state !== 'Todo') {
      adapter.setBacklog(
        adapter
          .getBacklog()
          .map((item) => (item.identifier === identifier ? { ...item, state } : item))
      );
    }
    return { ok: true, identifier: response.identifier || identifier, state };
  } catch (cause) {
    adapter?.setBacklog(previous);
    const detail = cause instanceof Error ? cause.message.trim() : '';
    const error =
      detail && !/^Story transition failed: \d+$/.test(detail)
        ? detail
        : 'Could not move this story to Todo. Please try again.';
    return { ok: false, identifier, state: 'Todo', error };
  }
}

export interface BlockedQuestionOption {
  label: string;
  recommended?: boolean;
  id?: string;
}

export interface BlockedQuestion {
  id: string;
  text: string;
  options: BlockedQuestionOption[];
  allow_other?: boolean;
  asked_at?: string;
  asked_by?: string;
}

export interface StorySpecs {
  identifier: string;
  acceptance_criteria: string;
  test_notes: string;
  copilot_prompt: string;
  blocked_by: string[];
  test_evidence: string[];
  started_at: string | null;
  completed_at: string | null;
  qa_verdict?: 'pass' | 'fail' | null;
  qa_findings?: string;
  qa_evidence?: string[];
  qa_reviewed_at?: string | null;
  qa_reviewer?: string | null;
  qa_submission_token?: string | null;
  qa_story_description?: string | null;
  submitted_for_review_at?: string | null;
  blocked_questions?: BlockedQuestion[];
}

export async function submitBlockedAnswer(
  identifier: string,
  questionId: string,
  payload: { option_id?: string; text?: string }
): Promise<void> {
  const resp = await fetch(
    `${API_BASE}/internal/stories/${encodeURIComponent(identifier)}/questions/${encodeURIComponent(questionId)}/answer`,
    {
      method: 'POST',
      headers: await apiHeaders(),
      body: JSON.stringify(payload),
    }
  );
  if (!resp.ok) throw new Error(`Answer failed: ${resp.status}`);
}

export async function getStorySpecs(identifier: string): Promise<StorySpecs> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${encodeURIComponent(identifier)}/specs`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Story specs failed: ${resp.status}`);
  return (await resp.json()) as StorySpecs;
}

export async function getAllStorySpecs(): Promise<StorySpecs[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/specs`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`All story specs failed: ${resp.status}`);
  return (await resp.json()) as StorySpecs[];
}

export async function setStorySpecs(
  identifier: string,
  specs: {
    acceptance_criteria: string;
    test_notes: string;
    copilot_prompt: string;
    blocked_by: string[];
    test_evidence: string[];
  }
): Promise<StorySpecs> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/${encodeURIComponent(identifier)}/specs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(specs),
  });
  if (!resp.ok) throw new Error(`Story specs save failed: ${resp.status}`);
  return (await resp.json()) as StorySpecs;
}

/** Phased content pipeline (blog + script) — types + clients. */
export interface OutlineSection {
  title: string;
  summary: string;
  focus_points: string[];
  weight: number;
}

export interface ScriptSource {
  title: string;
  url: string;
  content: string;
}

export interface ContentMetadata {
  title: string;
  titles: string[];
  description: string;
  tags: string[];
  slug: string;
  chapters: { time: string; title: string }[];
}

export type ContentFlow = 'blog' | 'script';

export interface ContentItem {
  id: string;
  kind: ContentFlow;
  phase: string;
  topic: string;
  angle: string;
  audience: string;
  tone: string;
  length: string;
  brief: Record<string, string> | null;
  outline: OutlineSection[];
  draft: string | null;
  metadata: Partial<ContentMetadata> | null;
  sources: ScriptSource[];
  error: string | null;
  created_at: string;
  updated_at: string;
}

/** Ordered phases for the content pipeline. */
export const PHASES = ['idea', 'research', 'outline', 'draft', 'revise', 'ready', 'done'] as const;

const FLOW_BASE = (flow: ContentFlow) => `${SOPHIA_BASE}/${flow}`;

export async function createIdea(
  flow: ContentFlow,
  topic: string,
  opts: { angle?: string; audience?: string; tone?: string } = {}
): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      topic,
      angle: opts.angle ?? '',
      audience: opts.audience,
      tone: opts.tone,
    }),
  });
  if (!resp.ok) throw new Error(`Create idea failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function listItems(flow: ContentFlow, phase?: string): Promise<ContentItem[]> {
  const q = phase ? `?phase=${encodeURIComponent(phase)}` : '';
  const resp = await fetch(`${FLOW_BASE(flow)}/items${q}`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`List items failed: ${resp.status}`);
  return unwrapListResponse<ContentItem>(await resp.json());
}

export async function getItem(flow: ContentFlow, id: string): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Get item failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function advanceItem(flow: ContentFlow, id: string): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}/advance`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Advance failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function backItem(flow: ContentFlow, id: string, phase: string): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}/back`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ phase }),
  });
  if (!resp.ok) throw new Error(`Back failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function patchItem(
  flow: ContentFlow,
  id: string,
  fields: Record<string, unknown>
): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(fields),
  });
  if (!resp.ok) throw new Error(`Patch item failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function reviseItem(
  flow: ContentFlow,
  id: string,
  scope: string,
  keepSections: string[]
): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}/revise`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ scope, keep_sections: keepSections }),
  });
  if (!resp.ok) throw new Error(`Revise failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function enhanceItem(
  flow: ContentFlow,
  id: string,
  instruction = ''
): Promise<ContentItem> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}/enhance`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ instruction }),
  });
  if (!resp.ok) throw new Error(`Enhance failed: ${resp.status}`);
  return (await resp.json()) as ContentItem;
}

export async function deleteItem(flow: ContentFlow, id: string): Promise<void> {
  const resp = await fetch(`${FLOW_BASE(flow)}/items/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Delete item failed: ${resp.status}`);
}

export async function suggestContentTopics(
  flow: ContentFlow,
  niche = 'homelab cloud AI'
): Promise<string[]> {
  const resp = await fetch(`${FLOW_BASE(flow)}/topics`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ niche }),
  });
  if (!resp.ok) throw new Error(`Topic suggestion failed: ${resp.status}`);
  return ((await resp.json()) as { topics: string[] }).topics;
}

/** Anomaly detection — flag + explain cluster anomalies (admin-gated /ask-api/anomalies). */
export interface Anomaly {
  service: string;
  metric: string;
  value: string;
  baseline: string;
  severity: 'info' | 'warning' | 'critical';
  cause: string;
  grafana_url: string | null;
  loki_url: string | null;
  observed_at: string;
}

export async function getAnomalies(): Promise<Anomaly[]> {
  const resp = await fetch(`${SOPHIA_BASE}/anomalies`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Anomalies failed: ${resp.status}`);
  return ((await resp.json()) as { anomalies: Anomaly[] }).anomalies;
}

/** 24h health history for one service (timeline + restarts + error count). */
export interface ServiceHistory {
  name: string;
  timeline: { ts: number; up: 0 | 1 }[];
  restarts: number;
  errors: number;
}

export async function getServiceHistory(name: string): Promise<ServiceHistory> {
  const resp = await fetch(`${API_BASE}/api/v1/services/${encodeURIComponent(name)}/history`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Service history failed: ${resp.status}`);
  return (await resp.json()) as ServiceHistory;
}

/** One synthetic dependency probe result, as reported by /api/v1/health-probes. */
export interface HealthProbe {
  name: string;
  status: 'ok' | 'fail';
  latency_ms: number | null;
  error: string | null;
  failure_state: 'invalid_config' | 'timeout' | 'error' | null;
  checked_at: string;
}

export interface HealthProbes {
  probes: HealthProbe[];
  status: string;
  checked_at: string;
}

export async function getHealthProbes(): Promise<HealthProbes> {
  const resp = await fetch(`${API_BASE}/api/v1/health-probes`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Health probes failed: ${resp.status}`);
  return (await resp.json()) as HealthProbes;
}

/** Aggregated release notes (recent merged PRs) across Complete Automate repos. */
export interface ReleaseNote {
  repo: string;
  number: number;
  title: string;
  merged_at: string;
  html_url: string;
}

export async function getReleaseNotes(): Promise<ReleaseNote[]> {
  const resp = await fetch(`${API_BASE}/api/v1/release-notes`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Release notes failed: ${resp.status}`);
  return ((await resp.json()) as { releases: ReleaseNote[] }).releases;
}

/** Structured log entry returned by the log explorer. */
export interface LogEntry {
  ts: number;
  line: string;
  app: string;
}

export interface LogQueryResult {
  entries: LogEntry[];
  query: string;
}

export async function queryLogs(params: {
  service?: string;
  text?: string;
  since_minutes?: number;
  limit?: number;
}): Promise<LogQueryResult> {
  const resp = await fetch(`${API_BASE}/api/v1/logs/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify(params),
  });
  if (!resp.ok) throw new Error(`Log query failed: ${resp.status}`);
  return (await resp.json()) as LogQueryResult;
}

export interface UserActivityEvent {
  type: string;
  outcome?: string | null;
  user?: {
    id?: string | null;
    email?: string | null;
    username?: string | null;
  } | null;
  session?: string | null;
  page?: string | null;
  referrer?: string | null;
  element?: string | null;
  message?: string | null;
  stack?: string | null;
  timestamp?: string | null;
  ts?: number | null;
}

export interface ActivityQueryResult {
  events: UserActivityEvent[];
  query: string;
  total: number;
}

export async function queryActivity(params: {
  user?: string;
  type?: string;
  page?: string;
  since_minutes?: number;
  limit?: number;
}): Promise<ActivityQueryResult> {
  const qs = new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== '')
      .map(([key, value]) => [key, String(value)])
  );
  const resp = await fetch(`${API_BASE}/api/v1/activity?${qs}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Activity query failed: ${resp.status}`);
  return (await resp.json()) as ActivityQueryResult;
}

/** Per-service metric timeseries for the metrics dashboard. */
export interface MetricSeries {
  key: string;
  label: string;
  unit: string;
  values: { ts: number; value: number }[];
  point_count: number;
  last_ts: number | null;
  state: 'fresh' | 'stale' | 'no_data';
}

export interface ServiceTelemetry {
  state: 'fresh' | 'stale' | 'no_data';
  stale_after_s: number;
  last_sample_ts: number | null;
  now_ts: number;
  series: Record<string, 'fresh' | 'stale' | 'no_data'>;
}

export interface ServiceMetrics {
  name: string;
  metrics: MetricSeries[];
  telemetry: ServiceTelemetry;
}

export async function getServiceMetrics(
  name: string,
  range = '1h',
  step = '1m'
): Promise<ServiceMetrics> {
  const params = new URLSearchParams({ range, step });
  const resp = await fetch(
    `${API_BASE}/api/v1/services/${encodeURIComponent(name)}/metrics?${params.toString()}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Service metrics failed: ${resp.status}`);
  return (await resp.json()) as ServiceMetrics;
}

/** Unified alert from the alert center. */
export interface Alert {
  id: string;
  source: string;
  name: string;
  severity: 'critical' | 'warning' | 'info';
  labels: Record<string, string>;
  acknowledged: boolean;
  muted_until: string | null;
  snoozed_until: string | null;
}

export async function getAlerts(): Promise<Alert[]> {
  const resp = await fetch(`${API_BASE}/api/v1/alerts`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Alerts failed: ${resp.status}`);
  return ((await resp.json()) as { alerts: Alert[] }).alerts;
}

async function postAlertAction(id: string, action: 'ack' | 'mute' | 'snooze', minutes?: number) {
  const resp = await fetch(`${API_BASE}/api/v1/alerts/${encodeURIComponent(id)}/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify(minutes !== undefined ? { minutes } : {}),
  });
  if (!resp.ok) throw new Error(`Alert ${action} failed: ${resp.status}`);
}

export const ackAlert = (id: string) => postAlertAction(id, 'ack');
export const muteAlert = (id: string, minutes = 60) => postAlertAction(id, 'mute', minutes);
export const snoozeAlert = (id: string, minutes = 60) => postAlertAction(id, 'snooze', minutes);

export const ALERT_CHANNELS = ['webpush', 'telegram', 'email', 'inapp'] as const;

export interface AlertRoutingTier {
  tier: 'critical' | 'warning' | 'info';
  channels: string[];
  ack_minutes: number;
  escalate_to: string;
  business_hours_only: boolean;
  enabled: boolean;
}

export type AlertRoutingUpdate = Partial<Omit<AlertRoutingTier, 'tier'>>;

export async function getAlertRouting(): Promise<AlertRoutingTier[]> {
  const resp = await fetch(`${API_BASE}/api/v1/alerts/routing`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Alert routing failed: ${resp.status}`);
  return ((await resp.json()) as { tiers: AlertRoutingTier[] }).tiers;
}

export async function updateAlertRouting(
  tier: AlertRoutingTier['tier'],
  data: AlertRoutingUpdate
): Promise<AlertRoutingTier> {
  const resp = await fetch(`${API_BASE}/api/v1/alerts/routing/${encodeURIComponent(tier)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify(data),
  });
  if (!resp.ok) throw new Error(`Alert routing update failed: ${resp.status}`);
  return (await resp.json()) as AlertRoutingTier;
}

/** The latest daily operations digest. */
export interface Digest {
  digest: string;
  created_at: string | null;
}

export async function getLatestDigest(profile?: string | null): Promise<Digest | null> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/digest/latest`, profile), {
    headers: await apiHeaders(),
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`Digest failed: ${resp.status}`);
  return (await resp.json()) as Digest;
}

export async function generateDigest(): Promise<{ digest: string; topics: string[] }> {
  const resp = await fetch(`${API_BASE}/api/v1/digest/generate`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Digest generate failed: ${resp.status}`);
  return (await resp.json()) as { digest: string; topics: string[] };
}

/** A persisted runnable-action audit entry. */
export interface ActionLogEntry {
  id: string;
  action_type: string;
  target: string;
  success: boolean;
  message: string;
  actor: string;
  created_at: string;
}

/** Execute a confirmed runnable action (restart_deployment | delete_pod). */
export async function runAction(
  type: string,
  target: string
): Promise<{ success: boolean; message: string }> {
  const resp = await fetch(`${API_BASE}/api/v1/actions/run`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ type, target }),
  });
  if (!resp.ok) throw new Error(`Action failed: ${resp.status}`);
  return (await resp.json()) as { success: boolean; message: string };
}

/** Return the runnable-action audit log, newest first. */
export async function getActionLog(): Promise<ActionLogEntry[]> {
  const resp = await fetch(`${API_BASE}/api/v1/actions/log`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Action log failed: ${resp.status}`);
  return ((await resp.json()) as { actions: ActionLogEntry[] }).actions;
}

/** A stored Apollo code analysis for one story. */
export interface CodeAnalysis {
  identifier: string;
  title: string;
  affected_files: string[];
  risk: string;
  effort: string;
  notes: string;
  code_inspected: boolean;
  standards: string[];
}

/** Read all stored Apollo code analyses (admin-gated /api/v1/code/analyses). */
export async function listCodeAnalyses(profile?: string | null): Promise<CodeAnalysis[]> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/code/analyses`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code analyses failed: ${resp.status}`);
  return unwrapListResponse<CodeAnalysis>(await resp.json());
}

export interface CodeMarkerFinding {
  repo: string;
  file: string;
  line: number;
  marker: string;
  text: string;
}

export interface CodeMarkerRepoCounts {
  real: number;
  suppressed: number;
}

export interface CodeMarkerCounts {
  real: number;
  suppressed: number;
  by_marker: Record<string, number>;
  by_suppression: Record<string, number>;
  by_repo: Record<string, CodeMarkerRepoCounts>;
}

export interface CodeMarkerScan {
  items: CodeMarkerFinding[];
  suppressions: CodeMarkerFinding[];
  count: number;
  counts?: CodeMarkerCounts;
}

export async function listCodeMarkers(): Promise<CodeMarkerScan> {
  const resp = await fetch(`${API_BASE}/api/v1/code/markers`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code markers scan failed: ${resp.status}`);
  const data = (await resp.json()) as Partial<Omit<CodeMarkerScan, 'counts'>> & {
    counts?: Partial<CodeMarkerCounts>;
  };
  const rawCounts = data.counts;
  const counts =
    rawCounts && typeof rawCounts === 'object'
      ? {
          real: rawCounts.real ?? data.items?.length ?? 0,
          suppressed: rawCounts.suppressed ?? data.suppressions?.length ?? 0,
          by_marker: rawCounts.by_marker ?? {},
          by_suppression: rawCounts.by_suppression ?? {},
          by_repo: rawCounts.by_repo ?? {},
        }
      : undefined;
  return {
    items: data.items ?? [],
    suppressions: data.suppressions ?? [],
    count: data.count ?? data.items?.length ?? 0,
    ...(counts ? { counts } : {}),
  };
}

export interface WikiArticle {
  id: string;
  title: string;
  content: string;
  tags: string[];
}

/** Fetch a single wiki article by id (admin-gated). */
export async function getWikiArticle(id: string): Promise<WikiArticle> {
  const resp = await fetch(`${API_BASE}/wiki/${encodeURIComponent(id)}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Wiki article fetch failed: ${resp.status}`);
  return (await resp.json()) as WikiArticle;
}

export interface WikiArticleSummary {
  id: string;
  title: string;
  tags: string[];
  author: string;
  updated_at: string;
}

/** List all wiki articles (admin-gated GET /wiki). */
export async function listWikiArticles(): Promise<WikiArticleSummary[]> {
  const resp = await fetch(`${API_BASE}/wiki`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Wiki articles fetch failed: ${resp.status}`);
  return ((await resp.json()) as { articles: WikiArticleSummary[] }).articles;
}

/** Search wiki articles by query (admin-gated GET /wiki/search/{query}). */
export async function searchWikiArticles(query: string): Promise<WikiArticleSummary[]> {
  const resp = await fetch(`${API_BASE}/wiki/search/${encodeURIComponent(query)}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Wiki article search failed: ${resp.status}`);
  return ((await resp.json()) as { articles: WikiArticleSummary[] }).articles;
}

/** Inline-edit a wiki article (admin-gated PUT /wiki/{id}). */
export async function updateWikiArticle(
  id: string,
  update: { title?: string; content?: string; tags?: string[] }
): Promise<WikiArticle> {
  const resp = await fetch(`${API_BASE}/wiki/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: await apiHeaders(),
    body: JSON.stringify(update),
  });
  if (!resp.ok) throw new Error(`Wiki article update failed: ${resp.status}`);
  return (await resp.json()) as WikiArticle;
}

/** Re-run Apollo's analysis for one story (admin-gated POST /api/v1/code/analyze). */
export async function analyzeCode(identifier: string): Promise<CodeAnalysis> {
  const resp = await fetch(`${API_BASE}/api/v1/code/analyze`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifier }),
  });
  if (!resp.ok) throw new Error(`Code analysis failed: ${resp.status}`);
  return (await resp.json()) as CodeAnalysis;
}

/** A story suggestion Apollo derives from real code analysis. */
export interface CodeSuggestion {
  id: string;
  title: string;
  description: string;
  affected_files: string[];
  risk: string;
  effort: string;
  rationale: string;
  priority_suggestion: number;
  status: string;
  created_at: string;
  created_identifier: string | null;
}

/** Ask Apollo to propose improvement stories (admin-gated POST /api/v1/code/suggest-stories). */
export async function suggestCodeStories(
  areas?: string[],
  limit?: number
): Promise<CodeSuggestion[]> {
  const resp = await fetch(`${API_BASE}/api/v1/code/suggest-stories`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ areas: areas ?? [], limit: limit ?? 5 }),
  });
  if (!resp.ok) throw new Error(`Code story suggestions failed: ${resp.status}`);
  return unwrapListResponse<CodeSuggestion>(await resp.json());
}

/** Read pending Apollo story suggestions (admin-gated GET /api/v1/code/suggest-stories). */
export async function listCodeSuggestions(profile?: string | null): Promise<CodeSuggestion[]> {
  const resp = await fetch(withProfileQuery(`${API_BASE}/api/v1/code/suggest-stories`, profile), {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code story suggestions failed: ${resp.status}`);
  return unwrapListResponse<CodeSuggestion>(await resp.json());
}

/** Accept an Apollo suggestion, creating a Linear story from it. */
export async function acceptCodeSuggestion(
  id: string
): Promise<{ identifier: string; url: string | null; suggestion_id: string }> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/suggest-stories/${encodeURIComponent(id)}/accept`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Code story suggestion accept failed: ${resp.status}`);
  return (await resp.json()) as {
    identifier: string;
    url: string | null;
    suggestion_id: string;
  };
}

/** Dismiss an Apollo suggestion without creating a story. */
export async function dismissCodeSuggestion(
  id: string
): Promise<{ suggestion_id: string; status: string }> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/suggest-stories/${encodeURIComponent(id)}/dismiss`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Code story suggestion dismiss failed: ${resp.status}`);
  return (await resp.json()) as { suggestion_id: string; status: string };
}

/** Coverage summary for the Code Analyst sweep (admin-gated GET /api/v1/code/coverage). */
export interface CodeCoverage {
  total_units: number;
  analysed: number;
  stale: number;
  unknown: number;
  pct_analysed: number;
  pct_stale?: number;
  pct_unknown?: number;
  last_sweep_at: string | null;
}

export async function getCodeCoverage(): Promise<CodeCoverage> {
  const resp = await fetch(`${API_BASE}/api/v1/code/coverage`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code coverage failed: ${resp.status}`);
  return (await resp.json()) as CodeCoverage;
}

export type CodeFindingCategory =
  'gap' | 'bug-risk' | 'standardisation' | 'missing-test' | 'duplication' | 'dead-code';
export type CodeFindingSeverity = 'low' | 'medium' | 'high';
export type CodeFindingStatus = 'pending' | 'approved' | 'dismissed';

/** A persisted Code Analyst sweep finding (GET /api/v1/code/findings). */
export interface CodeFinding {
  id: string;
  fingerprint: string;
  rule_id: string;
  category: CodeFindingCategory;
  severity: CodeFindingSeverity;
  repo: string;
  unit_id: string;
  file: string;
  line: number;
  title: string;
  evidence: string;
  what_to_fix: string;
  suggested_ticket_title: string;
  suggested_ticket_description: string;
  status: CodeFindingStatus;
  created_identifier: string | null;
  dismiss_reason: string;
  sweep_run_id: string;
  first_seen_at: string;
  last_seen_at: string;
  seen_count: number;
  created_at: string;
  updated_at: string;
}

export interface CodeFindingFilters {
  status?: string;
  repo?: string;
  severity?: string;
  category?: string;
  limit?: number;
  offset?: number;
}

export async function listCodeFindings(filters: CodeFindingFilters = {}): Promise<CodeFinding[]> {
  const params = new URLSearchParams();
  for (const key of ['status', 'repo', 'severity', 'category'] as const) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  if (filters.limit !== undefined) params.set('limit', String(filters.limit));
  if (filters.offset !== undefined) params.set('offset', String(filters.offset));
  const query = params.toString();
  const resp = await fetch(`${API_BASE}/api/v1/code/findings${query ? `?${query}` : ''}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code findings failed: ${resp.status}`);
  return unwrapListResponse<CodeFinding>(await resp.json());
}

/** One recorded run of the hourly Code Analyst sweep (GET /api/v1/code/sweep-runs). */
export interface CodeSweepRun {
  id?: string;
  sweep_run_id?: string;
  started_at?: string | null;
  finished_at?: string | null;
  status?: string;
  next_run_at?: string | null;
  items_scanned?: number;
  findings_count?: number;
  error?: string;
}

export async function listCodeSweepRuns(limit = 20): Promise<CodeSweepRun[]> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/sweep-runs?limit=${encodeURIComponent(String(limit))}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Code sweep runs failed: ${resp.status}`);
  return unwrapListResponse<CodeSweepRun>(await resp.json());
}

export interface CodeFindingApproveResult extends CodeFinding {
  identifier: string;
}

export async function approveCodeFinding(id: string): Promise<CodeFindingApproveResult> {
  const resp = await fetch(`${API_BASE}/api/v1/code/findings/${encodeURIComponent(id)}/approve`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Code finding approve failed: ${resp.status}`);
  return (await resp.json()) as CodeFindingApproveResult;
}

export async function dismissCodeFinding(id: string, reason: string): Promise<CodeFinding> {
  const resp = await fetch(`${API_BASE}/api/v1/code/findings/${encodeURIComponent(id)}/dismiss`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ reason }),
  });
  if (!resp.ok) throw new Error(`Code finding dismiss failed: ${resp.status}`);
  return (await resp.json()) as CodeFinding;
}

/** One dependency's reachability status, as reported by /api/v1/self-health. */
export interface SelfHealthDependency {
  name: string;
  status: 'up' | 'down' | 'error';
  latency_ms: number | null;
  error: string | null;
}

/** One self-health metric (uptime, error rate, latency) with thresholds + status. */
export interface SelfHealthMetric {
  key: string;
  label: string;
  unit: string;
  value: number | null;
  warn: number | null;
  critical: number | null;
  direction: string;
  status: 'healthy' | 'warning' | 'critical';
}

/** Hestia's own process health + dependency reachability (admin-gated). */
export interface SelfHealth {
  service: string;
  status: 'healthy' | 'degraded';
  version: string;
  uptime_seconds: number;
  memory_rss_mb: number;
  pid: number;
  dependencies: SelfHealthDependency[];
  metrics: SelfHealthMetric[];
  checked_at: string;
}

/** Fetch Hestia's self-health report (process vitals + dependency reachability). */
export async function getSelfHealth(): Promise<SelfHealth> {
  const resp = await fetch(`${API_BASE}/api/v1/self-health`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Self-health failed: ${resp.status}`);
  return (await resp.json()) as SelfHealth;
}

/** A screenshot library entry. */
export interface ScreenshotRecord {
  id: string;
  name: string;
  scene: string;
  website: string;
  s3_key: string | null;
  url: string | null;
  source_url: string | null;
  viewport: string;
  scope: string;
  created_at: string;
  capture_status?: string | null;
  capture_error?: string | null;
  capture_job?: string | null;
}

/** Input to add a screenshot: an uploaded image (base64) or a reference URL. */
export interface ScreenshotInput {
  name?: string;
  data?: string;
  url?: string;
  scene: string;
  website: string;
  viewport?: string;
  scope?: string;
}

export async function addScreenshot(input: ScreenshotInput): Promise<ScreenshotRecord> {
  const resp = await fetch(`${API_BASE}/api/v1/screenshots`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Screenshot upload failed: ${resp.status}`);
  return (await resp.json()) as ScreenshotRecord;
}

export async function listScreenshots(
  filters: {
    page?: string;
    viewport?: string;
    since?: string;
  } = {}
): Promise<ScreenshotRecord[]> {
  const params = new URLSearchParams();
  if (filters.page) params.set('page', filters.page);
  if (filters.viewport) params.set('viewport', filters.viewport);
  if (filters.since) params.set('since', filters.since);

  const query = params.toString();
  const resp = await fetch(`${API_BASE}/api/v1/screenshots${query ? `?${query}` : ''}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Screenshots list failed: ${resp.status}`);
  return unwrapListResponse<ScreenshotRecord>(await resp.json());
}

export interface DesignReviewVersion {
  version: number;
  decision: string;
  rationale: string;
  author: string;
  created_at: string;
}

export interface DesignReview {
  id: string;
  title: string;
  target: string;
  status: string;
  decision: string;
  rationale: string;
  author: string;
  version: number;
  versions: DesignReviewVersion[];
  created_at: string;
  updated_at: string;
}

export async function listDesignReviews(): Promise<DesignReview[]> {
  const resp = await fetch(`${API_BASE}/design-reviews`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Design reviews fetch failed: ${resp.status}`);
  return unwrapListResponse<DesignReview>(await resp.json());
}

export async function getDesignReviewHistory(id: string): Promise<DesignReviewVersion[]> {
  const resp = await fetch(`${API_BASE}/design-reviews/${encodeURIComponent(id)}/history`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Design review history failed: ${resp.status}`);
  const data = (await resp.json()) as { versions?: DesignReviewVersion[] };
  return data.versions ?? [];
}

export interface DesignerReviewResult {
  screenshot_id: string;
  action: string;
  review_id: string;
  version: number;
  suggestion_count: number;
  error: string;
}

export interface DesignerReviewRunResponse {
  reviewed: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  results: DesignerReviewResult[];
  errors: string[];
}

export async function runDesignerReview(
  input: { limit?: number; force?: boolean; screenshot_ids?: string[] } = {}
): Promise<DesignerReviewRunResponse> {
  const resp = await fetch(`${API_BASE}/designer/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await apiHeaders()) },
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Designer review run failed: ${resp.status}`);
  const data = (await resp.json()) as Partial<DesignerReviewRunResponse>;
  return {
    reviewed: data.reviewed ?? 0,
    created: data.created ?? 0,
    updated: data.updated ?? 0,
    skipped: data.skipped ?? 0,
    failed: data.failed ?? 0,
    results: data.results ?? [],
    errors: data.errors ?? [],
  };
}

export interface DesignSuggestion {
  title: string;
  description: string;
  severity: string;
  component: string;
  standard: string;
}

export interface DesignSuggestResponse {
  screenshot_id: string;
  standards_article: string;
  suggestions: DesignSuggestion[];
  warnings: string[];
}

export interface CaptureSuggestionsResponse {
  screenshot_id: string;
  status: string;
  suggestions: DesignSuggestion[];
  error: string | null;
  warnings: string[];
  standards_article: string;
  persisted: boolean;
  persist_error: string | null;
}

export async function getScreenshotSuggestions(
  id: string
): Promise<CaptureSuggestionsResponse | null> {
  const resp = await fetch(`${API_BASE}/api/v1/screenshots/${encodeURIComponent(id)}/suggestions`, {
    headers: await apiHeaders(),
  });
  if (resp.status === 404) return null;
  if (!resp.ok) throw new Error(`Screenshot suggestions failed: ${resp.status}`);
  return (await resp.json()) as CaptureSuggestionsResponse;
}

export async function suggestScreenshot(id: string): Promise<DesignSuggestResponse> {
  const resp = await fetch(`${API_BASE}/api/v1/screenshots/${id}/suggest`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Screenshot suggestion failed: ${resp.status}`);
  return (await resp.json()) as DesignSuggestResponse;
}

export async function deleteScreenshot(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/screenshots/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Screenshot deletion failed: ${resp.status}`);
}

export async function getScreenshotImage(id: string): Promise<string> {
  const resp = await fetch(`${API_BASE}/api/v1/screenshots/${id}/image`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Screenshot image failed: ${resp.status}`);
  const blob = await resp.blob();
  return URL.createObjectURL(blob);
}

/** Tone choices for the AI writers (script + blog). */
export const TONE_OPTIONS = [
  'professional',
  'friendly',
  'conversational',
  'casual',
  'formal',
  'authoritative',
  'enthusiastic',
  'humorous',
  'educational',
  'persuasive',
] as const;

/** Audience choices for the AI writers (script + blog). */
export const AUDIENCE_OPTIONS = [
  'general',
  'beginners',
  'intermediate',
  'advanced',
  'developers',
  'product managers',
  'business owners',
  'tech enthusiasts',
  'students',
] as const;

export const LEAD_STATES = ['discovery', 'contacted', 'qualified', 'won', 'not_interested'];

export interface LeadStageCountsResponse {
  counts: Record<string, number>;
  total: number;
}

export async function getLeadStageCounts(): Promise<LeadStageCountsResponse> {
  const resp = await fetch(`${API_BASE}/leads/stage-count`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Stage counts request failed: ${resp.status}`);
  const data = (await resp.json()) as Partial<LeadStageCountsResponse>;
  const counts = typeof data.counts === 'object' && data.counts !== null ? data.counts : {};
  return {
    counts,
    total:
      typeof data.total === 'number'
        ? data.total
        : Object.values(counts).reduce((sum, count) => sum + count, 0),
  };
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return d.toLocaleDateString();
}

/** Compute a freshness label + staleness flag from a timestamp (ms since epoch). */
export function freshness(ms: number, staleAfterMin = 10): { label: string; stale: boolean } {
  const ageMin = Math.max(0, (Date.now() - ms) / 60000);
  return { label: formatTime(new Date(ms).toISOString()), stale: ageMin > staleAfterMin };
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = d.getDate();
  const year = d.getFullYear();
  const hours = d.getHours().toString().padStart(2, '0');
  const mins = d.getMinutes().toString().padStart(2, '0');
  return `${month} ${day}, ${year} at ${hours}:${mins}`;
}

/** The lead sources the pythia collectors can emit, in display order. */
export const LEAD_SOURCES = [
  'reddit',
  'hackernews',
  'google_news',
  'indeed',
  'crunchbase',
  'producthunt',
] as const;

export function sourceIcon(source: string): string {
  switch (source) {
    case 'reddit':
      return '🤖';
    case 'hackernews':
      return '💬';
    case 'google_news':
      return '📰';
    case 'indeed':
      return '💼';
    case 'crunchbase':
      return '📊';
    case 'producthunt':
      return '🚀';
    default:
      return '📡';
  }
}

export function urgencyColor(urgency: string): string {
  switch (urgency) {
    case 'high':
      return 'text-red-400 bg-red-600/20';
    case 'medium':
      return 'text-yellow-400 bg-yellow-600/20';
    case 'low':
      return 'text-gray-400 bg-gray-600/20';
    default:
      return 'text-gray-500 bg-gray-600/10';
  }
}

export function stateColor(state: string): string {
  switch (state) {
    case 'discovery':
      return 'text-cyan-400 bg-cyan-600/20';
    case 'contacted':
      return 'text-blue-400 bg-blue-600/20';
    case 'qualified':
      return 'text-green-400 bg-green-600/20';
    case 'not_interested':
      return 'text-gray-500 bg-gray-600/20';
    case 'won':
      return 'text-yellow-400 bg-yellow-600/20';
    default:
      return 'text-gray-400 bg-gray-600/15';
  }
}

export function scoreColor(score: number): string {
  if (score >= 8) return 'text-green-400';
  if (score >= 5) return 'text-yellow-400';
  return 'text-gray-500';
}

export interface PushSubscriptionRecord {
  id: string;
  endpoint: string;
  created_at: string | null;
  user_agent: string;
}

export async function getVapidPublicKey(): Promise<{ public_key: string; subject: string }> {
  const resp = await fetch(`${API_BASE}/push/vapid-public-key`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load VAPID public key: ${resp.status}`);
  return (await resp.json()) as { public_key: string; subject: string };
}

export async function savePushSubscription(sub: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<PushSubscriptionRecord> {
  const resp = await fetch(`${API_BASE}/push/subscriptions`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      endpoint: sub.endpoint,
      keys: { p256dh: sub.p256dh, auth: sub.auth },
      user_agent: navigator.userAgent,
    }),
  });
  if (!resp.ok) throw new Error(`Failed to save push subscription: ${resp.status}`);
  return (await resp.json()) as PushSubscriptionRecord;
}

export async function listPushSubscriptions(): Promise<PushSubscriptionRecord[]> {
  const resp = await fetch(`${API_BASE}/push/subscriptions`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load push subscriptions: ${resp.status}`);
  return unwrapListResponse<PushSubscriptionRecord>(await resp.json());
}

export async function deletePushSubscription(id: string): Promise<boolean> {
  const resp = await fetch(`${API_BASE}/push/subscriptions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to delete push subscription: ${resp.status}`);
  return ((await resp.json()) as { deleted: boolean }).deleted;
}

export interface PushTestResult {
  endpoint: string;
  ok: boolean;
  error: string;
}

export interface PushTestResponse {
  sent: number;
  failed: number;
  results: PushTestResult[];
}

export async function sendTestNotification(): Promise<PushTestResponse> {
  const resp = await fetch(`${API_BASE}/push/test`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to send test notification: ${resp.status}`);
  return (await resp.json()) as PushTestResponse;
}

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  sender: string;
  created_at: string | null;
}

export interface CustomNotificationResponse {
  sent: number;
  failed: number;
  results: PushTestResult[];
  notification: NotificationRecord;
}

export async function sendCustomNotification(
  title: string,
  body: string
): Promise<CustomNotificationResponse> {
  const resp = await fetch(`${API_BASE}/push/send`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ title, body }),
  });
  if (!resp.ok) throw new Error(`Failed to send notification: ${resp.status}`);
  return (await resp.json()) as CustomNotificationResponse;
}

export async function listNotificationHistory(): Promise<NotificationRecord[]> {
  const resp = await fetch(`${API_BASE}/push/history`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load notification history: ${resp.status}`);
  return unwrapListResponse<NotificationRecord>(await resp.json());
}

export async function deleteNotificationHistory(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/push/history/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to delete notification: ${resp.status}`);
}

export function getPageTitle(tab: ViewState['tab']): string {
  if (tab === 'dashboard') return 'Signals and sections';
  if (tab === 'messages' || tab === 'message-detail') return 'Inbox workspace';
  return 'Pipeline workspace';
}

export interface ServiceProposal {
  id: string;
  title: string;
  target_service: string;
  kind: string;
  files: string[];
  change_summary: string;
  diff_sketch: string;
  rationale: string;
  risk: string;
  effort: string;
  test_plan: string;
  status: string;
  created_at: string;
  created_identifier?: string | null;
}

export interface DecompositionCandidate {
  name: string;
  split_from: string;
  why: string;
  principle: string;
  effort: string;
  migration_sketch: string;
  risk: string;
}

export interface DecompositionAntiPattern {
  service: string;
  issue: string;
  recommendation: string;
}

export interface DecompositionReport {
  id: string;
  summary: string;
  candidates: DecompositionCandidate[];
  anti_patterns: DecompositionAntiPattern[];
  status: string;
  created_at: string;
}

/** Propose service changes for the requested service and focus. */
export async function proposeServiceChanges(
  service: string,
  focus = ''
): Promise<ServiceProposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/code/service-proposals`, {
    method: 'POST',
    headers: {
      ...(await apiHeaders()),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ service, focus }),
  });
  if (!resp.ok) throw new Error(`Service proposal generation failed: ${resp.status}`);
  return unwrapListResponse<ServiceProposal>(await resp.json());
}

/** List service change proposals. */
export async function listServiceProposals(): Promise<ServiceProposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/code/service-proposals`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Service proposal listing failed: ${resp.status}`);
  return unwrapListResponse<ServiceProposal>(await resp.json());
}

/** Accept a service change proposal. */
export async function acceptServiceProposal(
  id: string
): Promise<{ identifier: string | null; url: string | null; proposal_id: string }> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/service-proposals/${encodeURIComponent(id)}/accept`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Service proposal accept failed: ${resp.status}`);
  return (await resp.json()) as {
    identifier: string | null;
    url: string | null;
    proposal_id: string;
  };
}

/** Dismiss a service change proposal. */
export async function dismissServiceProposal(
  id: string
): Promise<{ proposal_id: string; status: string }> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/service-proposals/${encodeURIComponent(id)}/dismiss`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Service proposal dismiss failed: ${resp.status}`);
  return (await resp.json()) as { proposal_id: string; status: string };
}

/** Generate a decomposition report. */
export async function generateDecomposition(): Promise<DecompositionReport> {
  const resp = await fetch(`${API_BASE}/api/v1/code/decomposition`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Decomposition generation failed: ${resp.status}`);
  return (await resp.json()) as DecompositionReport;
}

/** List decomposition reports. */
export async function listDecompositionReports(): Promise<DecompositionReport[]> {
  const resp = await fetch(`${API_BASE}/api/v1/code/decomposition`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Decomposition report listing failed: ${resp.status}`);
  return unwrapListResponse<DecompositionReport>(await resp.json());
}

/** Create a story from a decomposition candidate. */
export async function acceptDecompositionCandidate(
  reportId: string,
  candidateIndex: number
): Promise<{
  identifier: string | null;
  url: string | null;
  report_id: string;
  candidate_index: number;
}> {
  const resp = await fetch(
    `${API_BASE}/api/v1/code/decomposition/${encodeURIComponent(reportId)}/candidates/${candidateIndex}/accept`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Decomposition candidate accept failed: ${resp.status}`);
  return (await resp.json()) as {
    identifier: string | null;
    url: string | null;
    report_id: string;
    candidate_index: number;
  };
}

/** One month's lead count from the Hestia business analytics endpoint. */
export interface MonthlyLeadCount {
  month: string;
  count: number;
}

/** Typed Hestia business analytics response (COM-1048 GET /api/v1/analytics). */
export interface AnalyticsSummary {
  leads_per_month: MonthlyLeadCount[];
  response_time_ms: number | null;
  lead_response_time_hours: number | null;
  portfolio_value: number | null;
  portfolio_currency: string;
  generated_at: string;
  degraded: string[];
}

/** Alias matching the backend Pydantic model name. */
export type AnalyticsResponse = AnalyticsSummary;

function optionalNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Fetch the Hestia business analytics aggregation (admin-gated
 * GET /api/v1/analytics). Unwraps list responses/envelopes for leads_per_month
 * and normalises missing optional fields to null/empty defaults.
 */
export async function getAnalytics(): Promise<AnalyticsSummary> {
  const resp = await fetch(`${API_BASE}/api/v1/analytics`, {
    method: 'GET',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Analytics request failed: ${resp.status}`);
  const data = (await resp.json()) as {
    leads_per_month?: unknown;
    items?: unknown;
    response_time_ms?: unknown;
    lead_response_time_hours?: unknown;
    portfolio_value?: unknown;
    portfolio_currency?: unknown;
    generated_at?: unknown;
    degraded?: unknown;
  };
  return {
    leads_per_month: unwrapListResponse<MonthlyLeadCount>(data.leads_per_month ?? data.items),
    response_time_ms: optionalNumber(data.response_time_ms),
    lead_response_time_hours: optionalNumber(data.lead_response_time_hours),
    portfolio_value: optionalNumber(data.portfolio_value),
    portfolio_currency:
      typeof data.portfolio_currency === 'string' && data.portfolio_currency
        ? data.portfolio_currency
        : 'EUR',
    generated_at: typeof data.generated_at === 'string' ? data.generated_at : '',
    degraded: Array.isArray(data.degraded)
      ? data.degraded.filter((item): item is string => typeof item === 'string')
      : [],
  };
}

/** Alias for imperative call sites. */
export const fetchAnalytics = getAnalytics;

// --- QA Gaps API (issues-backed, COM-19) ---

export type QAGapCategory =
  'api-contract' | 'information-architecture' | 'authentication' | 'epic-level';

export type QAGapSeverity = 'low' | 'medium' | 'high' | 'critical';

export type QAGapStatus = 'open' | 'in-progress' | 'resolved' | 'wont-fix';

export interface QAGap {
  identifier: string;
  title: string;
  description: string;
  category: string;
  severity: string;
  status: string;
  discovered_in_story: string | null;
  prevention_procedure: string;
  resolved_in_story: string | null;
  created_at: string | null;
  created_by: string | null;
  updated_at: string | null;
}

export interface QAGapListResponse {
  items: QAGap[];
  total: number;
}

export interface QAGapCreateInput {
  title: string;
  description?: string;
  category: QAGapCategory;
  severity?: QAGapSeverity;
  discovered_in_story?: string | null;
  prevention_procedure?: string;
}

export interface QAGapUpdateInput {
  title?: string;
  description?: string;
  category?: QAGapCategory;
  severity?: QAGapSeverity;
  status?: QAGapStatus;
  prevention_procedure?: string;
  resolved_in_story?: string | null;
}

/** Create a new QA gap (issues-backed). */
export async function createQAGap(input: QAGapCreateInput): Promise<QAGap> {
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Create QA gap failed: ${resp.status}`);
  return (await resp.json()) as QAGap;
}

/** List QA gaps with optional filters (issues-backed). */
export async function listQAGaps(params?: {
  category?: string;
  severity?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<QAGapListResponse> {
  const search = new URLSearchParams();
  if (params?.category) search.set('category', params.category);
  if (params?.severity) search.set('severity', params.severity);
  if (params?.status) search.set('status', params.status);
  if (params?.limit !== undefined) search.set('limit', String(params.limit));
  if (params?.offset !== undefined) search.set('offset', String(params.offset));
  const query = search.size ? `?${search}` : '';
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps${query}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`List QA gaps failed: ${resp.status}`);
  return (await resp.json()) as QAGapListResponse;
}

/** Get a specific QA gap by identifier (issues-backed). */
export async function getQAGap(identifier: string): Promise<QAGap> {
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps/${encodeURIComponent(identifier)}`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Get QA gap failed: ${resp.status}`);
  return (await resp.json()) as QAGap;
}

/** Update a QA gap (issues-backed). */
export async function updateQAGap(identifier: string, input: QAGapUpdateInput): Promise<QAGap> {
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps/${encodeURIComponent(identifier)}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Update QA gap failed: ${resp.status}`);
  return (await resp.json()) as QAGap;
}

/** Delete a QA gap (issues-backed). */
export async function deleteQAGap(identifier: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps/${encodeURIComponent(identifier)}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Delete QA gap failed: ${resp.status}`);
}

/** List available QA gap categories. */
export async function listQAGapCategories(): Promise<string[]> {
  const resp = await fetch(`${API_BASE}/api/v1/qa-gaps/categories`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`List QA gap categories failed: ${resp.status}`);
  return (await resp.json()) as string[];
}

/** Fetch approved improvements from Hestia */
export interface Improvement {
  improvement_id: string;
  title: string;
  description: string;
  category: string;
  scope: string;
  priority: string;
  status: string;
  proposer: string;
  created_at: string;
}

export interface ImprovementListResponse {
  items: Improvement[];
  total: number;
  limit: number;
  offset: number;
}

export async function listImprovements(params?: {
  status?: string;
  category?: string;
  scope?: string;
  limit?: number;
  offset?: number;
}): Promise<ImprovementListResponse> {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.category) query.set('category', params.category);
  if (params?.scope) query.set('scope', params.scope);
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));

  const resp = await fetch(
    `${API_BASE}/api/v1/improvements${query.toString() ? `?${query.toString()}` : ''}`,
    { headers: await apiHeaders() }
  );
  if (!resp.ok) throw new Error(`Failed to load improvements: ${resp.status}`);
  return (await resp.json()) as ImprovementListResponse;
}
