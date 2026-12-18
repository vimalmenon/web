import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

export interface WorkflowStep {
  id: string;
  name: string;
  purpose: string;
  outputs: string[];
  research_only: boolean;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface WorkflowStepInput {
  name: string;
  purpose?: string;
  outputs?: string[];
  research_only?: boolean;
  order?: number;
}

export async function listWorkflowSteps(): Promise<WorkflowStep[]> {
  const resp = await fetch(`${API_BASE}/workflow-steps`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to load workflow steps: ${resp.status}`);
  return unwrapListResponse<WorkflowStep>(await resp.json());
}

export async function createWorkflowStep(input: WorkflowStepInput): Promise<WorkflowStep> {
  const resp = await fetch(`${API_BASE}/workflow-steps`, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to create workflow step: ${resp.status}`);
  return (await resp.json()) as WorkflowStep;
}

export async function updateWorkflowStep(
  id: string,
  input: Partial<WorkflowStepInput>
): Promise<WorkflowStep> {
  const resp = await fetch(`${API_BASE}/workflow-steps/${id}`, {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error(`Failed to update workflow step: ${resp.status}`);
  return (await resp.json()) as WorkflowStep;
}

export async function deleteWorkflowStep(id: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/workflow-steps/${id}`, {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Failed to delete workflow step: ${resp.status}`);
}
