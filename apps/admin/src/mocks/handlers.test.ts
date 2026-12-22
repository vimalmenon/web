// @vitest-environment node
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { API_BASE } from '../lib/helios';
import { handlers } from './handlers';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());

it('serves fixture specs and keeps edits in the mock API', async () => {
  const specsUrl = (id: string) => `${API_BASE}/po/story/${id}/specs`;
  const fixture = await fetch(specsUrl('COM-101'));
  expect(fixture.ok).toBe(true);
  expect((await fixture.json()).acceptance_criteria).not.toBe('');

  const url = specsUrl('COM-102');
  const empty = await fetch(url);
  expect(empty.ok).toBe(true);
  expect((await empty.json()).acceptance_criteria).toBe('');

  const draft = {
    acceptance_criteria: 'Demo acceptance criteria',
    test_notes: '',
    copilot_prompt: '',
    blocked_by: ['COM-101'],
    test_evidence: [],
  };
  const saved = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });
  expect(saved.ok).toBe(true);
  expect(await saved.json()).toMatchObject({ identifier: 'COM-102', ...draft });
  expect(await (await fetch(url)).json()).toMatchObject(draft);
  expect(await (await fetch(`${API_BASE}/po/specs`)).json()).toContainEqual(
    expect.objectContaining({ identifier: 'COM-102', ...draft })
  );
});

it('returns main story groups from the mock backlog', async () => {
  const response = await fetch(`${API_BASE}/po/backlog`);
  expect(response.ok).toBe(true);
  const { main_stories } = await response.json();
  expect(main_stories).toContainEqual(
    expect.objectContaining({
      identifier: 'COM-90',
      title: 'Admin observability',
      started: true,
      total_children: 2,
      done_children: 0,
      children: expect.arrayContaining([expect.objectContaining({ identifier: 'COM-101' })]),
    })
  );
});

it.each(['oracle', 'code-analyst'])('serves skills and objectives for %s', async (agentId) => {
  const [skills, objectives] = await Promise.all([
    fetch(`${API_BASE}/api/v1/agent-skills/${agentId}/summary?profile=completeautomate`),
    fetch(`${API_BASE}/api/v1/agent-objectives/${agentId}?profile=completeautomate`),
  ]);
  expect(skills.status).toBe(200);
  expect(objectives.status).toBe(200);
  expect(await skills.json()).toMatchObject({
    agent_id: agentId,
    counts: { created: 1, enhanced: 2, shared: 1, inherited: 1 },
    enhanced: { completeautomate: expect.any(Array), '': expect.any(Array) },
  });
  expect(await objectives.json()).toMatchObject({
    agent_id: agentId,
    objectives: [expect.objectContaining({ text: expect.any(String) })],
    items: [expect.objectContaining({ text: expect.any(String) })],
    responsibilities: ['Scope governance'],
  });
});
