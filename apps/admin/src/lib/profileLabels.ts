export const PROFILE_LABELS: Record<string, string> = {
  admin: 'Admin',
  completeautomate: 'Complete Automate',
  vimalmenon: 'Vimal Menon',
};

export function profileLabel(
  name: string | null | undefined,
  profiles?: readonly { name: string; label?: string | null }[] | null
): string {
  if (!name || !name.trim()) return 'Unassigned';
  const trimmed = name.trim();
  const fromProfiles = profiles?.find((profile) => profile.name === trimmed)?.label?.trim();
  return (
    fromProfiles ||
    (Object.prototype.hasOwnProperty.call(PROFILE_LABELS, trimmed)
      ? PROFILE_LABELS[trimmed]
      : trimmed)
  );
}
