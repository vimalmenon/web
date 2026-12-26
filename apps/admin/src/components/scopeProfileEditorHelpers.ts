export const INTENT_FIELDS = [
  { key: 'product', label: 'What the product is', placeholder: 'e.g. A scheduling platform' },
  { key: 'audience', label: 'Audience', placeholder: 'e.g. Operations teams' },
  { key: 'goals', label: 'Goals' },
  { key: 'outcomes', label: 'Outcomes' },
] as const;
export const EMPTY_INTENT = { product: '', audience: '', goals: [], outcomes: [] };
const KNOWN_FIELDS = new Set([
  'name',
  'label',
  'scope_text',
  'in_scope',
  'out_of_scope',
  'business_intent',
  ...INTENT_FIELDS.map(({ key }) => `business_intent.${key}`),
]);

export function parseList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function joinList(list: string[]): string {
  return list.join('\n');
}

export function extractErrors(err: unknown): {
  fieldErrors: Record<string, string[]>;
  formError: string;
} {
  const candidate = err as { message?: unknown; errors?: unknown; field?: unknown } | null;
  const message =
    typeof candidate?.message === 'string' && candidate.message
      ? candidate.message
      : 'Failed to save the scope profile.';
  const rawErrors =
    Array.isArray(candidate?.errors) && candidate.errors.length
      ? candidate.errors
      : [{ field: candidate?.field, message }];
  const fieldErrors: Record<string, string[]> = {};
  const formMessages: string[] = [];

  for (const entry of rawErrors) {
    if (!entry || typeof entry !== 'object') continue;
    const { field, message: fieldMessage } = entry as { field?: unknown; message?: unknown };
    if (typeof field !== 'string' || typeof fieldMessage !== 'string') continue;
    if (KNOWN_FIELDS.has(field)) {
      fieldErrors[field] = [...(fieldErrors[field] ?? []), fieldMessage];
    } else {
      formMessages.push(fieldMessage);
    }
  }

  const mapped = Object.keys(fieldErrors).length > 0;
  const formError = formMessages.length > 0 ? formMessages.join('; ') : mapped ? '' : message;
  return { fieldErrors, formError };
}
