import { fetchAuthSession } from 'aws-amplify/auth';
import type { ViewState } from './types';

/**
 * The backend, reached same-origin. nginx proxies /admin-api/ to Hestia (see
 * nginx.conf.template). Hestia verifies the Cognito bearer token server-side and
 * checks admin-group membership, so the access token must be sent with every
 * request — a missing/invalid token is rejected with 401.
 */
export const API_BASE = '/admin-api';

/**
 * The Sophia RAG service, reached same-origin. nginx proxies /ask-api/ to
 * Sophia (see nginx.conf.template), forwarding only the Cognito bearer token —
 * Sophia has no API key of its own.
 */
export const SOPHIA_BASE = '/ask-api';

/**
 * Build headers for a Hestia request, including the Cognito access token as a
 * Bearer credential.
 */
export async function apiHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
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

/**
 * Ask Sophia a question about the Complete Automate architecture. Returns the
 * grounded answer plus the sources it was cited from. Throws on a non-ok
 * response so callers can surface an error state.
 */
export async function askSophia(
  question: string
): Promise<{ answer: string; sources: SophiaSource[] }> {
  const resp = await fetch(`${SOPHIA_BASE}/ask`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) {
    throw new Error(`Sophia request failed: ${resp.status}`);
  }
  return (await resp.json()) as { answer: string; sources: SophiaSource[] };
}

/**
 * Ask Sophia about cluster logs — queries Loki and summarizes. Admin-only on
 * the backend, so it sends the Cognito bearer token via apiHeaders().
 */
export async function askSophiaLogs(
  question: string
): Promise<{ answer: string; sources: SophiaSource[] }> {
  const resp = await fetch(`${SOPHIA_BASE}/ask-logs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) {
    throw new Error(`Sophia logs request failed: ${resp.status}`);
  }
  return (await resp.json()) as { answer: string; sources: SophiaSource[] };
}

export interface BacklogItem {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
  parent: string | null;
  url: string | null;
  description: string | null;
}

export interface NextSuggestion {
  identifier: string;
  title: string;
  priority: number | null;
  epic: string | null;
}

/** Read the Linear COM backlog via Sophia's /po/backlog (admin-gated). */
export async function getBacklog(): Promise<BacklogItem[]> {
  const resp = await fetch(`${SOPHIA_BASE}/po/backlog`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Backlog request failed: ${resp.status}`);
  return ((await resp.json()) as { items: BacklogItem[] }).items;
}

/** Ask the AI product owner which story to pick up next. */
export async function suggestNext(): Promise<{
  recommendation: string;
  backlog: NextSuggestion[];
}> {
  const resp = await fetch(`${SOPHIA_BASE}/po/suggest-next`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Suggest-next failed: ${resp.status}`);
  return (await resp.json()) as { recommendation: string; backlog: NextSuggestion[] };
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

/** Create a Linear story from an approved suggestion. */
export async function createStory(
  title: string,
  description = '',
  priority?: number
): Promise<{ identifier: string; url: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/create-story`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ title, description, priority }),
  });
  if (!resp.ok) throw new Error(`Create-story failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; url: string | null };
}

/** A story the AI product owner generated from free-form input. */
export interface CreatedStory {
  identifier: string;
  url: string | null;
  title: string;
  description: string;
  priority: number | null;
}

/** Give free-form input to the AI product owner; it drafts + creates a new story. */
export async function createStoryFromInput(input: string): Promise<CreatedStory> {
  const resp = await fetch(`${SOPHIA_BASE}/po/create-from-input`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ input }),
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

/** YouTube script writer — jobs + topics (admin-gated via /ask-api/script/*). */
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

export interface Chapter {
  time: string;
  title: string;
}

export interface ScriptMetadata {
  title: string;
  titles: string[];
  description: string;
  tags: string[];
  chapters: Chapter[];
}

export interface ScriptJob {
  id: string;
  topic: string;
  focus_points: string[];
  status: string;
  progress: number;
  outline: OutlineSection[];
  script: string | null;
  metadata: ScriptMetadata | null;
  sources: ScriptSource[];
  error: string | null;
}

export async function submitScriptJob(
  topic: string,
  opts: { focusPoints?: string[]; audience?: string; length?: string; tone?: string } = {}
): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      topic,
      focus_points: opts.focusPoints ?? [],
      audience: opts.audience,
      length: opts.length,
      tone: opts.tone,
    }),
  });
  if (!resp.ok) throw new Error(`Script submit failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function listScriptJobs(): Promise<ScriptJob[]> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Script list failed: ${resp.status}`);
  return ((await resp.json()) as { jobs: ScriptJob[] }).jobs;
}

export async function regenerateScript(id: string, focusPoints: string[]): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}/regenerate`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ focus_points: focusPoints }),
  });
  if (!resp.ok) throw new Error(`Script regenerate failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function suggestTopics(niche = 'homelab cloud AI'): Promise<string[]> {
  const resp = await fetch(`${SOPHIA_BASE}/script/topics`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ niche }),
  });
  if (!resp.ok) throw new Error(`Topic suggestion failed: ${resp.status}`);
  return ((await resp.json()) as { topics: string[] }).topics;
}

export async function deleteScriptJob(id: string): Promise<void> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Script delete failed: ${resp.status}`);
}

export async function patchScriptJob(
  id: string,
  fields: { script?: string; title?: string; description?: string; tags?: string[] }
): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(fields),
  });
  if (!resp.ok) throw new Error(`Script patch failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function reviseScript(
  id: string,
  scope: string,
  focusPoints: string[],
  keepSections: string[]
): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}/revise`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ scope, focus_points: focusPoints, keep_sections: keepSections }),
  });
  if (!resp.ok) throw new Error(`Script revise failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function enhanceScript(id: string, instruction = ''): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}/enhance`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ instruction }),
  });
  if (!resp.ok) throw new Error(`Script enhance failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function markScriptDone(id: string): Promise<ScriptJob> {
  const resp = await fetch(`${SOPHIA_BASE}/script/jobs/${id}/done`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Script mark-done failed: ${resp.status}`);
  return (await resp.json()) as ScriptJob;
}

export async function decideNextStory(
  identifier: string,
  title: string,
  decision: 'approved' | 'denied'
): Promise<{ decision: string; title: string; identifier: string | null }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/next-story/decision`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifier, title, decision }),
  });
  if (!resp.ok) throw new Error(`Next-story decision failed: ${resp.status}`);
  return (await resp.json()) as { decision: string; title: string; identifier: string | null };
}

export async function enhanceStory(
  identifier: string,
  instruction: string
): Promise<{ identifier: string; title: string; description: string }> {
  const resp = await fetch(`${SOPHIA_BASE}/po/story/enhance`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ identifier, instruction }),
  });
  if (!resp.ok) throw new Error(`Story enhance failed: ${resp.status}`);
  return (await resp.json()) as { identifier: string; title: string; description: string };
}

/** Blog writer — AI blog post jobs (admin-gated via /ask-api/blog/*). */
export interface BlogMetadata {
  title: string;
  titles: string[];
  description: string;
  tags: string[];
  slug: string;
}

export interface BlogJob {
  id: string;
  topic: string;
  scope: string;
  status: string;
  progress: number;
  outline: OutlineSection[];
  post: string | null;
  metadata: BlogMetadata | null;
  sources: ScriptSource[];
  error: string | null;
}

export async function submitBlogJob(
  topic: string,
  opts: { scope?: string; audience?: string; length?: string; tone?: string } = {}
): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({
      topic,
      scope: opts.scope ?? '',
      audience: opts.audience,
      length: opts.length,
      tone: opts.tone,
    }),
  });
  if (!resp.ok) throw new Error(`Blog submit failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function listBlogJobs(): Promise<BlogJob[]> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs`, { headers: await apiHeaders() });
  if (!resp.ok) throw new Error(`Blog list failed: ${resp.status}`);
  return ((await resp.json()) as { jobs: BlogJob[] }).jobs;
}

export async function regenerateBlog(id: string, scope: string): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}/regenerate`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ scope }),
  });
  if (!resp.ok) throw new Error(`Blog regenerate failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function deleteBlogJob(id: string): Promise<void> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Blog delete failed: ${resp.status}`);
}

export async function patchBlogJob(
  id: string,
  fields: { post?: string; title?: string; description?: string; tags?: string[] }
): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(fields),
  });
  if (!resp.ok) throw new Error(`Blog patch failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function reviseBlog(
  id: string,
  scope: string,
  keepSections: string[]
): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}/revise`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ scope, keep_sections: keepSections }),
  });
  if (!resp.ok) throw new Error(`Blog revise failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function enhanceBlog(id: string, instruction = ''): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}/enhance`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ instruction }),
  });
  if (!resp.ok) throw new Error(`Blog enhance failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function markBlogDone(id: string): Promise<BlogJob> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/jobs/${id}/done`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Blog mark-done failed: ${resp.status}`);
  return (await resp.json()) as BlogJob;
}

export async function suggestBlogTopics(niche = 'homelab cloud AI'): Promise<string[]> {
  const resp = await fetch(`${SOPHIA_BASE}/blog/topics`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ niche }),
  });
  if (!resp.ok) throw new Error(`Blog topic suggestion failed: ${resp.status}`);
  return ((await resp.json()) as { topics: string[] }).topics;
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
  'business owners',
  'tech enthusiasts',
  'students',
] as const;

export const LEAD_STATES = ['discovery', 'contacted', 'qualified', 'won', 'not_interested'];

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

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const month = d.toLocaleString('en-US', { month: 'short' });
  const day = d.getDate();
  const year = d.getFullYear();
  const hours = d.getHours().toString().padStart(2, '0');
  const mins = d.getMinutes().toString().padStart(2, '0');
  return `${month} ${day}, ${year} at ${hours}:${mins}`;
}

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

export function getPageTitle(tab: ViewState['tab']): string {
  if (tab === 'dashboard') return 'Signals and sections';
  if (tab === 'messages' || tab === 'message-detail') return 'Inbox workspace';
  return 'Pipeline workspace';
}
