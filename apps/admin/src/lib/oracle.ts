import { API_BASE, apiHeaders } from './helios';

export interface Guideline {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: number;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface OracleDecision {
  id: string;
  question: string;
  decision: string;
  rationale: string;
  clarifying_question: string;
  guidelines_used: string[];
  correct: boolean | null;
  created_at: string;
}

export interface OracleFocus {
  focus: string;
  top_guidelines: Guideline[];
  recent_decisions: OracleDecision[];
}

export interface Proposal {
  id: string;
  type: string;
  title: string;
  content: string;
  category: string;
  priority: number;
  status: string;
  created_at: string;
}

export async function getOracleFocus(): Promise<OracleFocus> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/focus`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load Oracle focus: ${resp.status}`);
  return (await resp.json()) as OracleFocus;
}

export async function listGuidelines(): Promise<Guideline[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load guidelines: ${resp.status}`);
  const data = (await resp.json()) as { items: Guideline[] };
  return data.items;
}

export async function upsertGuideline(input: {
  id?: string;
  title: string;
  content: string;
  category?: string;
  priority?: number;
  tags?: string[];
}): Promise<Guideline> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to save guideline: ${resp.status}`);
  return (await resp.json()) as Guideline;
}

export async function deleteGuideline(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/guidelines/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to delete guideline: ${resp.status}`);
}

export async function queryOracle(question: string): Promise<OracleDecision> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/query`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify({ question }),
  });
  if (!resp.ok) throw new Error(`Oracle query failed: ${resp.status}`);
  const result = (await resp.json()) as { decision: OracleDecision };
  return result.decision;
}

export async function listDecisions(): Promise<OracleDecision[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/decisions`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load decisions: ${resp.status}`);
  return (await resp.json()) as OracleDecision[];
}

export async function flagDecision(
  id: string,
  correct: boolean,
  note?: string
): Promise<OracleDecision> {
  const resp = await fetch(
    `${API_BASE}/api/v1/oracle/decisions/${id}/feedback?correct=${correct}&note=${encodeURIComponent(note ?? '')}`,
    {
      method: 'POST',
      headers: await apiHeaders(),
    }
  );
  if (!resp.ok) throw new Error(`Failed to flag decision: ${resp.status}`);
  return (await resp.json()) as OracleDecision;
}

export async function proposeImprovements(): Promise<Proposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/improve`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to propose improvements: ${resp.status}`);
  return (await resp.json()) as Proposal[];
}

export async function listProposals(): Promise<Proposal[]> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load proposals: ${resp.status}`);
  const data = (await resp.json()) as { items: Proposal[] };
  return data.items;
}

export async function approveProposal(id: string): Promise<Proposal> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals/${id}/approve`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to approve proposal: ${resp.status}`);
  return (await resp.json()) as Proposal;
}

export async function rejectProposal(id: string): Promise<Proposal> {
  const resp = await fetch(`${API_BASE}/api/v1/oracle/proposals/${id}/reject`, {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to reject proposal: ${resp.status}`);
  return (await resp.json()) as Proposal;
}
