import { useAuth } from '../context/AuthContext';
import { resolveSectionPermissions } from '../lib/sectionPermissions';

export function useSectionPermissions() {
  const { isAdmin, groups } = useAuth();
  return resolveSectionPermissions({ isAdmin, groups });
}
