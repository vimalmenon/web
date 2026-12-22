import { Badge } from './ui';

export function ProfileScopeNotice({
  profile,
  mode,
  note,
  className = '',
}: {
  profile: string;
  mode: 'scoped' | 'all-profile' | 'fallback';
  note?: string | null;
  className?: string;
}) {
  return (
    <p
      role="status"
      data-profile-scope={mode}
      className={`mb-4 flex min-w-0 flex-wrap items-center gap-2 break-words text-sm text-muted ${className}`}
    >
      <Badge
        tone={mode === 'fallback' ? 'warning' : mode === 'all-profile' ? 'info' : 'success'}
        wrap
      >
        Showing {profile}
      </Badge>
      {mode === 'all-profile' && (
        <span>All-profile totals — this view cannot filter by profile yet.</span>
      )}
      {mode === 'fallback' && (
        <span className="min-w-0 wrap-anywhere">
          Profile filter unavailable — showing all-profile totals.{note ? ` ${note}` : ''}
        </span>
      )}
      {mode !== 'fallback' && note && <span className="min-w-0 wrap-anywhere">{note}</span>}
    </p>
  );
}
