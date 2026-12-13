import { useEffect, useState } from 'react';
import { API_BASE, apiHeaders } from './helios';

let cached: Record<string, string> | null = null;
let inflight: Promise<Record<string, string>> | null = null;

export async function getStoryFeatures(): Promise<Record<string, string>> {
  const resp = await fetch(`${API_BASE}/api/v1/story-features`, {
    headers: await apiHeaders(),
  });
  if (!resp.ok) throw new Error(`Story features request failed: ${resp.status}`);
  return ((await resp.json()) as { mapping: Record<string, string> }).mapping;
}

export function useStoryFeatures(): {
  features: Record<string, string>;
  loading: boolean;
  error: boolean;
  featureFor: (identifier: string) => string | null;
} {
  const [features, setFeatures] = useState<Record<string, string>>(cached ?? {});
  const [loading, setLoading] = useState(cached === null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (cached !== null) return;

    const request =
      inflight ??
      (inflight = getStoryFeatures()
        .then((result) => {
          cached = result;
          return result;
        })
        .catch((reason) => {
          cached = {};
          throw reason;
        })
        .finally(() => {
          inflight = null;
        }));

    request
      .then((result) => {
        setFeatures(result);
        setLoading(false);
      })
      .catch(() => {
        setFeatures({});
        setLoading(false);
        setError(true);
      });
  }, []);

  return {
    features,
    loading,
    error,
    featureFor: (identifier) => features[identifier] ?? null,
  };
}
