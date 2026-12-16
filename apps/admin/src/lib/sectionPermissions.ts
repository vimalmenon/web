export type IntegratedSection = 'sophia' | 'qa';

export interface SectionPermissions {
  sophia: boolean;
  qa: boolean;
}

export function resolveSectionPermissions(input: {
  isAdmin?: boolean;
  groups?: readonly string[] | null;
}): SectionPermissions {
  const groups = (input.groups ?? []).map((group) => group.trim().toLowerCase()).filter(Boolean);
  const explicit = new Set<IntegratedSection>();

  if (groups.includes('sophia')) explicit.add('sophia');
  if (groups.includes('qa') || groups.includes('qa-team')) explicit.add('qa');

  if (explicit.size > 0) {
    return { sophia: explicit.has('sophia'), qa: explicit.has('qa') };
  }

  return { sophia: input.isAdmin === true, qa: input.isAdmin === true };
}
