/** Typed admin client for the Hestia integration settings endpoints. */
import { unwrapListResponse } from './api';
import { API_BASE, apiHeaders } from './helios';

/** An integration record as returned by Hestia (`IntegrationResponse`). */
export interface Integration {
  id: string;
  name: string;
  type: string;
  description: string;
  enabled: boolean;
  config: Record<string, unknown>;
  created_at: string | null;
  updated_at: string | null;
  updated_by: string | null;
}

/** `{ items: [...] }` envelope returned by `GET /api/v1/integrations`. */
export interface IntegrationListResponse {
  items: Integration[];
}

/** Body accepted when creating an integration (`POST /api/v1/integrations`). */
export interface IntegrationCreateInput {
  id: string;
  name?: string;
  type?: string;
  description?: string;
  enabled?: boolean;
  config?: Record<string, unknown>;
}

/** Body accepted when updating an integration (`PATCH /api/v1/integrations/{id}`). */
export interface IntegrationUpdateInput {
  name?: string;
  type?: string;
  description?: string;
  enabled?: boolean;
  config?: Record<string, unknown>;
}

/** Result of `POST /api/v1/integrations/{id}/test` (`IntegrationTestResponse`). */
export interface IntegrationTestResult {
  integration_id: string;
  success: boolean;
  message: string;
  details: Record<string, unknown>;
  tested_at: string;
}

export const INTEGRATIONS_URL = `${API_BASE}/api/v1/integrations`;

function integrationUrl(id: string, suffix = ''): string {
  return `${INTEGRATIONS_URL}/${encodeURIComponent(id)}${suffix}`;
}

async function readErrorDetail(resp: Response): Promise<string | null> {
  try {
    const data = (await resp.json()) as { detail?: unknown };
    return typeof data.detail === 'string' && data.detail.trim() ? data.detail : null;
  } catch {
    return null;
  }
}

async function errorMessage(resp: Response, fallback: string): Promise<string> {
  const detail = await readErrorDetail(resp);
  return detail ?? `${fallback}: ${resp.status}`;
}

/** List integrations, unwrapping the `{ items: [...] }` ListResponse to `.items`. */
export async function listIntegrations(fetchImpl: typeof fetch = fetch): Promise<Integration[]> {
  const resp = await fetchImpl(INTEGRATIONS_URL, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(await errorMessage(resp, 'Failed to load integrations'));
  }
  const raw: unknown = await resp.json();
  return unwrapListResponse<Integration>(raw);
}

/** Create an integration and return the stored record. */
export async function createIntegration(
  input: IntegrationCreateInput,
  fetchImpl: typeof fetch = fetch
): Promise<Integration> {
  const resp = await fetchImpl(INTEGRATIONS_URL, {
    method: 'POST',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) {
    throw new Error(await errorMessage(resp, 'Failed to create integration'));
  }
  return (await resp.json()) as Integration;
}

/** Update an integration and return the stored record. */
export async function updateIntegration(
  id: string,
  input: IntegrationUpdateInput,
  fetchImpl: typeof fetch = fetch
): Promise<Integration> {
  const resp = await fetchImpl(integrationUrl(id), {
    method: 'PATCH',
    headers: await apiHeaders(),
    body: JSON.stringify(input),
  });
  if (!resp.ok) {
    throw new Error(await errorMessage(resp, 'Failed to update integration'));
  }
  return (await resp.json()) as Integration;
}

/** Delete an integration. */
export async function deleteIntegration(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  const resp = await fetchImpl(integrationUrl(id), {
    method: 'DELETE',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(await errorMessage(resp, 'Failed to delete integration'));
  }
}

/** Send a test notification for an integration and return the test result. */
export async function testIntegration(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<IntegrationTestResult> {
  const resp = await fetchImpl(integrationUrl(id, '/test'), {
    method: 'POST',
    headers: await apiHeaders(),
  });
  if (!resp.ok) {
    throw new Error(await errorMessage(resp, 'Failed to test integration'));
  }
  return (await resp.json()) as IntegrationTestResult;
}

/** Connect an integration by creating its configuration. */
export async function connectIntegration(
  input: IntegrationCreateInput,
  fetchImpl: typeof fetch = fetch
): Promise<Integration> {
  return createIntegration(input, fetchImpl);
}

/** Configure an existing integration and return the stored record. */
export async function configureIntegration(
  id: string,
  input: IntegrationUpdateInput,
  fetchImpl: typeof fetch = fetch
): Promise<Integration> {
  return updateIntegration(id, input, fetchImpl);
}

/** Disconnect an integration by deleting its configuration. */
export async function disconnectIntegration(
  id: string,
  fetchImpl: typeof fetch = fetch
): Promise<void> {
  return deleteIntegration(id, fetchImpl);
}

export const connect = connectIntegration;
export const configure = configureIntegration;
export const disconnect = disconnectIntegration;

export const integrationsClient = {
  list: listIntegrations,
  connect: connectIntegration,
  configure: configureIntegration,
  test: testIntegration,
  disconnect: disconnectIntegration,
};
