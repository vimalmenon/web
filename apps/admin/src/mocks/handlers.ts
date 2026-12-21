import { http, HttpResponse } from 'msw';
import { API_BASE } from '../lib/helios';
import type { setStorySpecs, StorySpecs } from '../lib/helios';
import type { ScopeChangeStoryInput } from '../lib/oracle';
import * as fixtures from './fixtures';

const storySpecsPath = `${API_BASE}/po/story/:identifier/specs`;
const storySpecs = new Map(fixtures.storySpecs.map((specs) => [specs.identifier, specs]));
const scopeChangeRequests = [...fixtures.scopeChangeRequests];
let nextScopeStoryId = 9000;

function getMockStorySpecs(identifier: string): StorySpecs | undefined {
  const saved = storySpecs.get(identifier);
  if (saved) return saved;
  const story = fixtures.backlog.find((item) => item.identifier === identifier);
  if (!story) return undefined;
  return {
    identifier,
    acceptance_criteria: '',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: [],
    test_evidence: [],
    started_at: story.started_at ?? null,
    completed_at: story.completed_at ?? null,
  };
}

export const handlers = [
  http.get(`${API_BASE}/wiki/ai-team`, () => HttpResponse.json(fixtures.wikiAiTeam)),
  http.get(`${API_BASE}/messages`, () => HttpResponse.json({ messages: fixtures.messages })),
  http.get(`${API_BASE}/leads`, () => HttpResponse.json({ leads: fixtures.leads })),
  http.get(`${API_BASE}/leads/:leadId`, ({ params }) => {
    const lead = fixtures.leads.find((l) => l.id === params.leadId);
    return lead
      ? HttpResponse.json(lead)
      : HttpResponse.json({ error: 'not found' }, { status: 404 });
  }),
  http.get(`${API_BASE}/po/backlog`, () =>
    HttpResponse.json({ items: fixtures.backlog, main_stories: fixtures.mainStories })
  ),
  http.get<{ identifier: string }>(storySpecsPath, ({ params }) => {
    const specs = getMockStorySpecs(params.identifier);
    return specs
      ? HttpResponse.json(specs)
      : HttpResponse.json({ error: 'not found' }, { status: 404 });
  }),
  http.post<{ identifier: string }, Parameters<typeof setStorySpecs>[1]>(
    storySpecsPath,
    async ({ params, request }) => {
      const current = getMockStorySpecs(params.identifier);
      if (!current) return HttpResponse.json({ error: 'not found' }, { status: 404 });
      const specs = { ...current, ...(await request.json()), identifier: params.identifier };
      storySpecs.set(params.identifier, specs);
      return HttpResponse.json(specs);
    }
  ),
  http.get(`${API_BASE}/po/recent-activity`, () =>
    HttpResponse.json({ items: fixtures.recentActivity, computed_at: new Date().toISOString() })
  ),
  http.get(`${API_BASE}/po/capture-status`, () =>
    HttpResponse.json({ items: fixtures.captureStatus })
  ),
  http.get(`${API_BASE}/po/ux-suggestions`, () =>
    HttpResponse.json({ items: fixtures.uxSuggestions })
  ),
  http.post(`${API_BASE}/po/ux-suggestions/:id/create-story`, ({ params }) =>
    HttpResponse.json({ identifier: 'COM-900', url: null, suggestion_id: String(params.id) })
  ),
  http.get(`${API_BASE}/po/roadmap`, () => HttpResponse.json(fixtures.roadmap)),
  http.get(`${API_BASE}/po/readiness`, () => HttpResponse.json(fixtures.readiness)),
  http.get(`${API_BASE}/po/burndown`, () => HttpResponse.json(fixtures.burndown)),
  http.get(`${API_BASE}/po/traceability`, () => HttpResponse.json(fixtures.traceability)),
  http.get(`${API_BASE}/po/specs`, () => HttpResponse.json([...storySpecs.values()])),
  http.get(`${API_BASE}/po/focus`, () => HttpResponse.json({ focus: fixtures.focus })),
  http.get(`${API_BASE}/api/v1/code/analyses`, () =>
    HttpResponse.json({ items: fixtures.codeAnalyses })
  ),
  http.get(`${API_BASE}/api/v1/code/suggest-stories`, () =>
    HttpResponse.json({ items: fixtures.codeSuggestions })
  ),
  http.get(`${API_BASE}/api/v1/self-health`, () => HttpResponse.json(fixtures.selfHealth)),
  http.get(`${API_BASE}/api/v1/services/status`, () => HttpResponse.json(fixtures.serviceStatus)),
  http.get(`${API_BASE}/api/v1/services/:name/history`, ({ params }) =>
    HttpResponse.json({
      ...fixtures.serviceHistory,
      name: String(params.name),
    })
  ),
  http.get(`${API_BASE}/api/v1/cluster/nodes`, () => HttpResponse.json({ nodes: fixtures.nodes })),
  http.get(`${API_BASE}/anomalies`, () => HttpResponse.json({ anomalies: fixtures.anomalies })),
  http.get(`${API_BASE}/api/v1/alerts`, () => HttpResponse.json({ alerts: fixtures.alerts })),
  http.get(`${API_BASE}/api/v1/health-probes`, () => HttpResponse.json(fixtures.healthProbes)),
  http.get(`${API_BASE}/api/v1/alerts/routing`, () =>
    HttpResponse.json({ tiers: fixtures.alertRouting })
  ),
  http.get(`${API_BASE}/api/v1/release-notes`, () =>
    HttpResponse.json({ releases: fixtures.releaseNotes })
  ),
  http.get(`${API_BASE}/api/v1/digest/latest`, () => HttpResponse.json(fixtures.digest)),
  http.get(`${API_BASE}/api/v1/oracle/focus`, () => HttpResponse.json(fixtures.oracleFocus)),
  http.get(`${API_BASE}/api/v1/oracle/guidelines`, () =>
    HttpResponse.json({ items: fixtures.guidelines })
  ),
  http.get(`${API_BASE}/api/v1/oracle/scope/change-requests`, () =>
    HttpResponse.json({ items: scopeChangeRequests })
  ),
  http.get(`${API_BASE}/api/v1/oracle/scope/change-requests/:id`, ({ params }) => {
    const request = scopeChangeRequests.find((item) => item.id === params.id);
    return request
      ? HttpResponse.json(request)
      : HttpResponse.json({ error: 'not found' }, { status: 404 });
  }),
  http.get(`${API_BASE}/api/v1/oracle/scope/change-requests/:id/decisions`, ({ params }) =>
    HttpResponse.json({
      request_id: String(params.id),
      items: fixtures.scopeChangeDecisions.filter((item) => item.request_id === params.id),
    })
  ),
  http.post(`${API_BASE}/api/v1/oracle/scope/change-requests/:id/transition`, ({ params }) => {
    const current = scopeChangeRequests.find((item) => item.id === params.id);
    if (!current) return HttpResponse.json({ error: 'not found' }, { status: 404 });
    return HttpResponse.json({ request: current, decision: null, applied: true, error: null });
  }),
  http.post<{ id: string }, { stories: ScopeChangeStoryInput[] }>(
    `${API_BASE}/api/v1/oracle/scope/change-requests/:id/stories`,
    async ({ params, request }) => {
      const index = scopeChangeRequests.findIndex((item) => item.id === params.id);
      const current = scopeChangeRequests[index];
      if (!current)
        return HttpResponse.json({ detail: 'Scope change request not found' }, { status: 404 });
      if (current.status !== 'Approved' && current.status !== 'approved') {
        return HttpResponse.json(
          { detail: 'Scope change request must be Approved before creating stories' },
          { status: 400 }
        );
      }
      const { stories } = await request.json();
      const created_at = new Date().toISOString();
      const created = stories.map(({ title, priority = 3 }) => ({
        identifier: `COM-${nextScopeStoryId++}`,
        title,
        url: null,
        priority,
        created_at,
      }));
      const updated = {
        ...current,
        linked_stories: [...(current.linked_stories ?? []), ...created],
      };
      scopeChangeRequests[index] = updated;
      return HttpResponse.json({ request: updated, created });
    }
  ),
  http.get(`${API_BASE}/push/history`, () => HttpResponse.json({ items: fixtures.notifications })),
  http.get(`${API_BASE}/api/v1/screenshots`, () =>
    HttpResponse.json({ items: fixtures.screenshots })
  ),
  http.get(`${API_BASE}/design-reviews`, () =>
    HttpResponse.json({ items: fixtures.designReviews })
  ),
  http.get(`${API_BASE}/design-reviews/:id/history`, ({ params }) => {
    const review = fixtures.designReviews.find((r) => r.id === params.id);
    return review
      ? HttpResponse.json({ id: review.id, versions: review.versions })
      : HttpResponse.json({ error: 'not found' }, { status: 404 });
  }),
  http.post(`${API_BASE}/designer/review`, () =>
    HttpResponse.json({
      reviewed: 1,
      created: 0,
      updated: 1,
      skipped: 1,
      failed: 0,
      results: [],
      errors: [],
    })
  ),
  http.get(`${API_BASE}/portfolio`, () => HttpResponse.json(fixtures.portfolio)),
];
