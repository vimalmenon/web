export const MOCK_API_ENABLED = import.meta.env.VITE_USE_MOCK_API === 'true';

export function isMockMode(): boolean {
  return MOCK_API_ENABLED;
}
