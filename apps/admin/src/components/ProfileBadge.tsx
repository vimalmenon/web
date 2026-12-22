import type { ScopeProfile } from '../lib/oracle';
import { profileLabel } from '../lib/profileLabels';
import { Badge, type Tone } from './ui';

export default function ProfileBadge({
  profile,
  profiles,
  prefix = '',
  size = 'md',
  tone,
  wrap = true,
  className = '',
}: {
  profile: string | null | undefined;
  profiles?: readonly Pick<ScopeProfile, 'name' | 'label'>[] | null;
  prefix?: string;
  size?: 'sm' | 'md';
  tone?: Tone;
  wrap?: boolean;
  className?: string;
}) {
  return (
    <Badge
      tone={tone ?? (profile?.trim() ? 'info' : 'neutral')}
      size={size}
      wrap={wrap}
      className={className}
    >
      {prefix}
      {profileLabel(profile, profiles)}
    </Badge>
  );
}
