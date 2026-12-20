/** Returns a bare list or the first array under items, videos, or articles, in that order. */
export function unwrapListPayload<T = unknown>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];

  if (payload !== null && typeof payload === 'object') {
    const response = payload as Record<string, unknown>;
    for (const key of ['items', 'videos', 'articles']) {
      const value = response[key];
      if (Array.isArray(value)) return value as T[];
    }
  }

  return [];
}

export const unwrapListResponsePayload = unwrapListPayload;
