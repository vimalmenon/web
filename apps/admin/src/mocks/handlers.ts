import { http, HttpResponse } from 'msw';
import { API_BASE } from '../lib/helios';
import type { setStorySpecs, StorySpecs } from '../lib/helios';
import type {
  FocusAreas,
  FocusAreasFallback,
  ScopeAuditEvent,
  ScopeChangeDuplicateResolution,
  ScopeChangeStoryInput,
  ScopeProfileCreateRequest,
  ScopeProfileUpdateRequest,
} from '../lib/oracle';
import * as fixtures from './fixtures';
import type { QaGap } from '../lib/qaGaps';
import { AGENTS } from '../lib/agents';

const storySpecsPath = `${API_BASE}/po/story/:identifier/specs`;
const storySpecs = new Map(fixtures.storySpecs.map((specs) => [specs.identifier, specs]));
const scopeChangeRequests = [...fixtures.scopeChangeRequests];
const scopeAuditEvents: ScopeAuditEvent[] = [];
const qaGaps: QaGap[] = [...fixtures.qaGaps];
const scopeProfilesPath = `${API_BASE}/api/v1/oracle/scope/profiles`;
const scopeProfiles = new Map(fixtures.scopeProfiles.map((profile) => [profile.name, profile]));
const focusAreasPath = `${API_BASE}/api/v1/oracle/focus-areas`;
const profileFocusAreas = new Map<string, FocusAreas>();
const focusFallback: FocusAreasFallback = {
  focuses: ['Operational safety'],
  active: null,
  features: { 'Operational safety': null },
};

function getFocusAreas(profile: string): FocusAreas {
  const own = profileFocusAreas.get(profile);
  const inherited = !own?.focuses.length;
  return {
    ...(inherited ? focusFallback : own),
    profile,
    inherited,
    version: own?.version ?? 0,
    updated_at: own?.updated_at ?? null,
    fallback: focusFallback,
  };
}

function saveFocusAreas(profile: string, areas: FocusAreasFallback) {
  profileFocusAreas.set(profile, {
    ...areas,
    version: (profileFocusAreas.get(profile)?.version ?? 0) + 1,
    updated_at: new Date().toISOString(),
  });
  return HttpResponse.json(getFocusAreas(profile));
}

type FocusRequest = { profile?: string; name: string; feature?: string };

let nextScopeStoryId = 9000;
let mockGovernanceSnapshotAt: string | null = null;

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
  http.get(`${API_BASE}/leads/stage-count`, () =>
    HttpResponse.json({ counts: { discovery: 1, qualified: 2, won: 0 }, total: 3 })
  ),
  http.get(`${API_BASE}/leads/:leadId`, ({ params }) => {
    const lead = fixtures.leads.find((l) => l.id === params.leadId);
    return lead
      ? HttpResponse.json(lead)
      : HttpResponse.json({ error: 'not found' }, { status: 404 });
  }),
  http.get(`${API_BASE}/po/backlog`, () =>
    HttpResponse.json({ items: fixtures.backlog, main_stories: fixtures.mainStories })
  ),
  http.post(`${API_BASE}/api/v1/telemetry`, () => HttpResponse.json({ ok: true })),
  http.post(`${API_BASE}/api/v1/events`, () => HttpResponse.json({ accepted: true })),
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
  http.get(`${API_BASE}/po/governance/drift`, () =>
    HttpResponse.json(
      mockGovernanceSnapshotAt
        ? {
            has_snapshot: true,
            snapshot_id: 'latest',
            snapshot_created_at: mockGovernanceSnapshotAt,
            items: [],
          }
        : {
            has_snapshot: false,
            snapshot_id: null,
            snapshot_created_at: null,
            items: [],
          }
    )
  ),
  http.post(`${API_BASE}/po/governance/snapshot`, () => {
    mockGovernanceSnapshotAt = new Date().toISOString();
    return HttpResponse.json({
      id: 'latest',
      created_at: mockGovernanceSnapshotAt,
      story_count: fixtures.backlog.length,
    });
  }),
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
  http.get(`${API_BASE}/api/v1/code/coverage`, () => HttpResponse.json(fixtures.codeCoverage)),
  http.get(`${API_BASE}/api/v1/code/findings`, () =>
    HttpResponse.json({ items: fixtures.codeFindings })
  ),
  http.get(`${API_BASE}/api/v1/code/sweep-runs`, () =>
    HttpResponse.json({ items: fixtures.codeSweepRuns })
  ),
  http.post(`${API_BASE}/api/v1/code/findings/:id/approve`, ({ params }) => {
    const finding = fixtures.codeFindings.find((item) => item.id === String(params.id));
    if (!finding) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({
      ...finding,
      status: 'approved',
      created_identifier: 'COM-900',
      identifier: 'COM-900',
    });
  }),
  http.post(`${API_BASE}/api/v1/code/findings/:id/dismiss`, async ({ params, request }) => {
    const finding = fixtures.codeFindings.find((item) => item.id === String(params.id));
    if (!finding) return new HttpResponse(null, { status: 404 });
    const body = (await request.json()) as { reason?: string };
    return HttpResponse.json({
      ...finding,
      status: 'dismissed',
      dismiss_reason: body.reason ?? '',
    });
  }),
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
  http.get(focusAreasPath, ({ request }) =>
    HttpResponse.json(getFocusAreas(new URL(request.url).searchParams.get('profile') ?? 'admin'))
  ),
  http.post<never, FocusRequest>(focusAreasPath, async ({ request }) => {
    const { profile = 'admin', name, feature = null } = await request.json();
    const own = profileFocusAreas.get(profile);
    return saveFocusAreas(profile, {
      focuses: [...(own?.focuses ?? []), name],
      active: own?.active ?? null,
      features: { ...own?.features, [name]: feature },
    });
  }),
  http.delete<never, FocusRequest>(focusAreasPath, async ({ request }) => {
    const { profile = 'admin', name } = await request.json();
    const own = profileFocusAreas.get(profile);
    if (!own?.focuses.includes(name)) {
      return HttpResponse.json({ detail: `Focus '${name}' does not exist` }, { status: 404 });
    }
    const features = { ...own.features };
    delete features[name];
    return saveFocusAreas(profile, {
      focuses: own.focuses.filter((focus) => focus !== name),
      active: own.active === name ? null : own.active,
      features,
    });
  }),
  http.post<never, FocusRequest>(`${focusAreasPath}/activate`, async ({ request }) => {
    const { profile = 'admin', name, feature } = await request.json();
    const current = getFocusAreas(profile);
    return saveFocusAreas(profile, {
      focuses: current.inherited ? [name] : current.focuses,
      active: name,
      features: {
        ...(current.inherited ? {} : current.features),
        [name]: feature ?? current.features[name] ?? null,
      },
    });
  }),
  http.post<never, { profile?: string }>(`${focusAreasPath}/clear`, async ({ request }) => {
    const { profile = 'admin' } = request.body ? await request.json() : {};
    const own = profileFocusAreas.get(profile);
    return saveFocusAreas(profile, { focuses: [], features: {}, ...own, active: null });
  }),
  http.post<never, { profile?: string }>(`${focusAreasPath}/derive`, async ({ request }) => {
    const { profile = 'admin' } = request.body ? await request.json() : {};
    const intent = scopeProfiles.get(profile)?.business_intent;
    const focuses = intent
      ? [
          ...new Set(
            [intent.product, intent.audience, ...intent.goals, ...intent.outcomes].filter(Boolean)
          ),
        ]
      : [];
    return saveFocusAreas(profile, {
      focuses,
      active: null,
      features: Object.fromEntries(focuses.map((focus) => [focus, null])),
    });
  }),
  http.get(scopeProfilesPath, () =>
    HttpResponse.json({ items: [...scopeProfiles.values()], active_profile: 'admin' })
  ),
  http.post<never, ScopeProfileCreateRequest>(scopeProfilesPath, async ({ request }) => {
    const body = await request.json();
    if (scopeProfiles.has(body.name)) {
      return HttpResponse.json({ detail: `profile ${body.name} already exists` }, { status: 409 });
    }
    const profile = {
      label: '',
      scope_text: '',
      in_scope: [],
      out_of_scope: [],
      business_intent: { product: '', audience: '', goals: [], outcomes: [] },
      ...body,
      created_at: new Date().toISOString(),
      updated_at: null,
    };
    scopeProfiles.set(profile.name, profile);
    return HttpResponse.json(profile, { status: 201 });
  }),
  http.put<{ name: string }, ScopeProfileUpdateRequest>(
    `${scopeProfilesPath}/:name`,
    async ({ params, request }) => {
      const current = scopeProfiles.get(params.name);
      if (!current) return HttpResponse.json({ detail: 'Profile not found' }, { status: 404 });
      const profile = {
        ...current,
        ...(await request.json()),
        updated_at: new Date().toISOString(),
      };
      scopeProfiles.set(profile.name, profile);
      return HttpResponse.json(profile);
    }
  ),
  http.get(`${API_BASE}/api/v1/oracle/guidelines`, () =>
    HttpResponse.json({ items: fixtures.guidelines })
  ),
  http.get(`${API_BASE}/api/v1/oracle/scope/audit`, ({ request }) => {
    const limit = Number(new URL(request.url).searchParams.get('limit') ?? 50);
    return HttpResponse.json({ items: scopeAuditEvents.slice(0, limit) });
  }),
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
  http.post<{ id: string; candidate: string; action: string }, { actor?: string; reason?: string }>(
    `${API_BASE}/api/v1/oracle/scope/change-requests/:id/duplicate-flags/:candidate/:action`,
    async ({ params: { id, candidate, action }, request }) => {
      if (action !== 'dismiss' && action !== 'merge')
        return HttpResponse.json({ detail: 'Invalid duplicate flag action' }, { status: 400 });
      let body;
      try {
        body = request.body ? await request.json() : {};
      } catch {
        return HttpResponse.json({ detail: 'Invalid resolution body' }, { status: 400 });
      }
      const { actor = 'admin', reason = '' } = body ?? {};
      const index = scopeChangeRequests.findIndex((item) => item.id === id);
      const current = scopeChangeRequests[index];
      if (!current)
        return HttpResponse.json({ detail: 'change request not found' }, { status: 404 });
      if (current.duplicate_resolutions?.some((item) => item.candidate_request_id === candidate))
        return HttpResponse.json({ detail: 'duplicate flag already resolved' }, { status: 409 });
      if (!current.duplicate_candidates?.some((item) => item.request_id === candidate))
        return HttpResponse.json({ detail: 'duplicate flag not found' }, { status: 404 });

      const merging = action === 'merge';
      const targetIndex = scopeChangeRequests.findIndex((item) => item.id === candidate);
      const target = scopeChangeRequests[targetIndex];
      if (merging && (!target || !['Draft', 'Submitted', 'Under Review'].includes(target.status)))
        return HttpResponse.json({ detail: 'merge target is not open' }, { status: 409 });

      const now = new Date().toISOString();
      const audit_event_id = `dup-${scopeAuditEvents.length + 1}`;
      const resolution: ScopeChangeDuplicateResolution = {
        candidate_request_id: candidate,
        decision: merging ? 'merged' : 'dismissed',
        actor,
        reason,
        decided_at: now,
        merged_into: merging ? candidate : null,
        audit_event_id,
      };
      const updated = {
        ...current,
        duplicate_candidates: current.duplicate_candidates.filter(
          (item) => item.request_id !== candidate
        ),
        duplicate_resolutions: [...(current.duplicate_resolutions ?? []), resolution],
        ...(merging && {
          status: 'Withdrawn',
          resolution: 'merged',
          merged_into: candidate,
          merged_at: now,
        }),
      };
      scopeChangeRequests[index] = updated;
      const candidate_request = merging
        ? {
            ...target,
            merged_requests: [
              ...(target.merged_requests ?? []),
              {
                request_id: id,
                requested_by: current.requested_by,
                note: current.note,
                merged_at: now,
                merged_by: actor,
              },
            ],
          }
        : null;
      if (candidate_request) scopeChangeRequests[targetIndex] = candidate_request;
      scopeAuditEvents.unshift({
        id: audit_event_id,
        event_type: 'duplicate_flag_resolution',
        action: resolution.decision,
        actor,
        reason,
        request_id: id,
        candidate_request_id: candidate,
        decision: resolution.decision,
        merged_into: resolution.merged_into,
        from_version: 0,
        to_version: 0,
        changed_at: now,
        scope_text_changed: false,
        in_scope: { added: [], removed: [] },
        out_of_scope: { added: [], removed: [] },
      });
      return HttpResponse.json({ request: updated, resolution, audit_event_id, candidate_request });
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
  http.get(`${API_BASE}/agents`, () => HttpResponse.json({ items: AGENTS })),
  http.get(`${API_BASE}/api/v1/agent-registry/records`, () =>
    HttpResponse.json({
      items: AGENTS.map((agent) => ({
        agent_id: agent.id,
        name: agent.name,
        role: agent.role,
        responsibilities: agent.responsibilities,
        parent_id: agent.reportsTo,
        profile_enabled: ['admin', 'completeautomate', 'vimalmenon'],
        objectives: [],
        lessons_enabled: true,
      })),
    })
  ),
  http.get(`${API_BASE}/api/v1/agent-self-improvement/summary`, () =>
    HttpResponse.json(fixtures.agentSelfImprovement)
  ),
  http.get(`${API_BASE}/api/v1/agent-self-improvement/trends`, () =>
    HttpResponse.json({
      generated_at: '2026-12-22T12:00:00+00:00',
      range: 'weeks',
      bucket_unit: 'week',
      period_count: 12,
      profile: null,
      enabled_agents: [],
      agent_count: 0,
      total: 0,
      items: [],
      errors: [],
    })
  ),
  http.get(`${API_BASE}/api/v1/agent-skills/:agentId/summary`, ({ params }) => {
    const agentId = String(params.agentId);
    const summaries = fixtures.agentSkillSummaries;
    const summary = Object.prototype.hasOwnProperty.call(summaries, agentId)
      ? summaries[agentId]
      : summaries.oracle;
    return HttpResponse.json({ ...summary, agent_id: agentId });
  }),
  http.get(`${API_BASE}/api/v1/agent-objectives/:agentId`, ({ params }) => {
    const agentId = String(params.agentId);
    const objectives = fixtures.agentObjectives;
    const response = Object.prototype.hasOwnProperty.call(objectives, agentId)
      ? objectives[agentId]
      : objectives.oracle;
    return HttpResponse.json({ ...response, agent_id: agentId });
  }),
  http.get(`${API_BASE}/api/v1/agent-outcomes/:agentId`, ({ params }) => {
    const agentId = String(params.agentId);
    return HttpResponse.json({
      items: fixtures.agentOutcomes[agentId as keyof typeof fixtures.agentOutcomes] ?? [],
    });
  }),
  http.get(`${API_BASE}/api/v1/agent-lessons/:agentId`, ({ params }) => {
    const agentId = String(params.agentId);
    return HttpResponse.json({
      agent_id: agentId,
      items: fixtures.agentLessons[agentId as keyof typeof fixtures.agentLessons] ?? [],
    });
  }),
  http.post(`${API_BASE}/api/v1/agent-lessons/:agentId/:lessonId/retire`, ({ params }) => {
    const agentId = String(params.agentId);
    const lessonId = String(params.lessonId);
    const lessons = fixtures.agentLessons[agentId as keyof typeof fixtures.agentLessons] ?? [];
    const lesson = lessons.find((item) => item.id === lessonId);
    if (!lesson) return HttpResponse.json({ detail: 'lesson not found' }, { status: 404 });
    return HttpResponse.json({
      ...lesson,
      status: 'retired',
      retired_at: new Date().toISOString(),
    });
  }),
  http.get(`${API_BASE}/api/v1/qa/gaps`, () =>
    HttpResponse.json({ items: qaGaps, total: qaGaps.length })
  ),
  http.post(`${API_BASE}/api/v1/qa/gaps/scan`, () =>
    HttpResponse.json({
      scanned_at: new Date().toISOString(),
      created: 0,
      updated: qaGaps.length,
      suppressed: 0,
      total: qaGaps.length,
      by_category: {},
      errors: [],
      items: qaGaps,
    })
  ),
  http.post(`${API_BASE}/api/v1/qa/gaps/:id/triage`, async ({ params, request }) => {
    const gap = qaGaps.find((item) => item.id === String(params.id));
    if (!gap) return HttpResponse.json({ detail: 'gap not found' }, { status: 404 });
    const body = (await request.json()) as { action?: string; note?: string };
    const statusMap: Record<string, QaGap['status']> = {
      accept: 'accepted',
      dismiss: 'dismissed',
      reopen: 'open',
    };
    gap.status = statusMap[body.action ?? ''] ?? gap.status;
    gap.triage_note = body.note ?? '';
    gap.updated_at = new Date().toISOString();
    return HttpResponse.json(gap);
  }),
];
