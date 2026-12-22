import {
  DEFAULT_PROFILE_NAME,
  useActiveProfile,
  useOptionalActiveProfile,
  type ActiveProfileContextValue,
} from '../lib/activeProfile';
import { useAgentSkillsForProfile, type AgentSkillSummaryItem } from '../lib/agentSkills';
import { profileLabel } from '../lib/profileLabels';
import { Badge, Card, EmptyNote, ErrorNote, Skeleton } from './ui';

function SkillList({
  items,
  label,
  empty,
  kind,
  profile,
  profiles,
}: {
  items: AgentSkillSummaryItem[];
  label: string;
  empty: string;
  kind: 'created' | 'enhanced' | 'shared' | 'inherited';
  profile?: string;
  profiles?: ActiveProfileContextValue['profiles'];
}) {
  if (!items.length) return <EmptyNote>{empty}</EmptyNote>;

  return (
    <ul className="space-y-2" role="list" aria-label={label}>
      {items.map((item) => {
        const profileId = item.profile_id || profile;
        const canonicalProfile = profileLabel(profileId, profiles);
        const sources = [
          ...new Set([item.source, item.source_scope_key, item.scope_key, item.source_agent]),
        ];
        return (
          <li key={item.id} className="min-w-0 break-words wrap-anywhere text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{item.name}</span>
              <Badge wrap>{item.scope}</Badge>
              {kind === 'enhanced' && item.version != null && <Badge>v{item.version}</Badge>}
              {kind === 'inherited' && (
                <>
                  {profileId && <Badge wrap>{profileId}</Badge>}
                  {profileId && canonicalProfile !== profileId && <span>{canonicalProfile}</span>}
                  {sources.map(
                    (source) =>
                      source && (
                        <Badge wrap key={source}>
                          {source}
                        </Badge>
                      )
                  )}
                </>
              )}
            </div>
            {item.description && <p className="text-muted">{item.description}</p>}
            {kind === 'created' && item.created_at && (
              <p className="text-muted">
                Created <time dateTime={item.created_at}>{item.created_at}</time>
              </p>
            )}
            {kind === 'enhanced' && (
              <>
                {item.updated_at && (
                  <p className="text-muted">
                    Updated <time dateTime={item.updated_at}>{item.updated_at}</time>
                  </p>
                )}
                {item.digest_run_id && (
                  <p className="text-muted">Digest run {item.digest_run_id}</p>
                )}
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function AgentSkillsPanel({
  agentId,
  profile,
  compact = false,
  className = '',
}: {
  agentId: string;
  profile?: string;
  compact?: boolean;
  className?: string;
}) {
  const optionalProfile = useOptionalActiveProfile();
  const requiredProfile = useActiveProfile();
  const {
    activeProfile,
    loading: activeProfileLoading,
    profiles,
  } = optionalProfile ?? requiredProfile;
  const effectiveProfile = profile ?? activeProfile ?? undefined;
  const profileLoading = activeProfileLoading && !activeProfile;
  const profileKey = effectiveProfile?.trim();
  const canonicalProfile = profileLabel(profileKey || DEFAULT_PROFILE_NAME, profiles);
  const displayProfile =
    profileKey && canonicalProfile !== profileKey
      ? `${canonicalProfile} (${profileKey})`
      : canonicalProfile;
  const { summary, objectives, loading, error, reload } = useAgentSkillsForProfile(
    agentId,
    effectiveProfile,
    { enabled: !profileLoading }
  );
  const enhanced = Object.entries(summary?.enhanced ?? {});
  const precedence = summary?.precedence ?? ['profile_role', 'profile', 'role', 'shared'];
  const rank = (scope: AgentSkillSummaryItem['scope']) => {
    const index = precedence.indexOf(scope);
    return index === -1 ? precedence.length : index;
  };
  const inherited = [...(summary?.inherited ?? [])].sort((a, b) => rank(a.scope) - rank(b.scope));
  const roleObjectives = objectives?.objectives?.length
    ? objectives.objectives
    : (objectives?.items ?? []);
  const counts = summary?.counts ?? {
    created: summary?.created?.length ?? 0,
    enhanced: Object.values(summary?.enhanced ?? {}).reduce(
      (total, items) => total + items.length,
      0
    ),
    shared: summary?.shared?.length ?? 0,
    inherited: summary?.inherited?.length ?? 0,
  };
  const isLoading = profileLoading || loading;
  const disabled =
    summary?.disabled ||
    summary?.kill_switch_disabled ||
    summary?.kill_switch_state?.disabled === true ||
    summary?.kill_switch?.disabled === true;
  const disabledBy =
    summary?.disabled_by ??
    summary?.kill_switch_state?.disabled_by ??
    summary?.kill_switch?.disabled_by;
  const lastDigest = summary?.last_digest_run_id || summary?.digest_run_id;

  return (
    <Card
      data-testid="agent-skills-panel"
      className={`min-w-0 space-y-3 ${compact ? '' : 'sm:col-span-2'} ${className}`}
    >
      <h2 className="font-semibold">Skills and objectives</h2>
      <p className="break-words wrap-anywhere text-sm text-muted">Profile: {displayProfile}</p>
      {isLoading ? (
        <Skeleton rows={4} label="Loading agent skills" />
      ) : error !== null || !summary || !objectives ? (
        <ErrorNote onRetry={reload}>{error ?? 'Unable to load agent skills.'}</ErrorNote>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 break-words wrap-anywhere text-sm">
            <Badge wrap tone={disabled ? 'warning' : 'success'}>
              {disabled
                ? `Kill switch: disabled${typeof disabledBy === 'string' && disabledBy ? ` (${disabledBy})` : ''}`
                : 'Kill switch: enabled'}
            </Badge>
            {lastDigest && <span className="text-muted">Last digest run {lastDigest}</span>}
          </div>
          <section className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">Skills created</h3>
              <Badge>{counts.created}</Badge>
            </div>
            <SkillList
              kind="created"
              items={summary.created ?? []}
              label="Skills created"
              empty={`No skills learned yet for ${displayProfile}.`}
            />
          </section>
          <section className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">Enhanced skills</h3>
              <Badge>{counts.enhanced}</Badge>
            </div>
            {enhanced.length ? (
              enhanced.map(([profileId, items]) => {
                const normalizedId = profileId.trim().toLowerCase();
                const label = normalizedId ? profileLabel(profileId, profiles) : 'role/shared';
                const isActive = normalizedId !== '' && normalizedId === profileKey?.toLowerCase();
                return (
                  <div
                    key={profileId}
                    className={`min-w-0 space-y-1 ${isActive ? 'rounded-card border border-primary/40 p-2' : ''}`}
                  >
                    <h4 className="flex flex-wrap items-center gap-2 break-words wrap-anywhere text-sm font-medium">
                      <Badge wrap>{profileId || label}</Badge>
                      {profileId && label !== profileId && <span>{label}</span>}
                      {isActive && <Badge>Active profile</Badge>}
                    </h4>
                    <SkillList
                      kind="enhanced"
                      items={items}
                      label={`Enhanced skills for ${profileId || 'role'}`}
                      empty="No enhanced skills yet."
                    />
                  </div>
                );
              })
            ) : (
              <EmptyNote>No enhanced skills yet.</EmptyNote>
            )}
          </section>
          <section className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">Shared skills</h3>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-medium">Shared</h4>
              <Badge>{counts.shared}</Badge>
            </div>
            <SkillList
              kind="shared"
              items={summary.shared ?? []}
              label="Shared skills"
              empty="No shared skills yet."
            />
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-medium">Inherited</h4>
              <Badge>{counts.inherited}</Badge>
            </div>
            <SkillList
              kind="inherited"
              items={inherited}
              label="Inherited skills"
              empty="No inherited skills yet."
              profile={summary.profile_id || summary.profile || effectiveProfile}
              profiles={profiles}
            />
          </section>
          <section className="min-w-0 space-y-2">
            <h3 className="text-sm font-semibold">Business objectives</h3>
            {objectives.role && (
              <p className="break-words wrap-anywhere text-sm text-muted">
                Role: {objectives.role}
              </p>
            )}
            {roleObjectives.length ? (
              <ul className="space-y-2" role="list" aria-label="Business objectives">
                {roleObjectives.map(({ text, metric, source, responsibility }, index) => (
                  <li
                    key={`${text}:${index}`}
                    className="min-w-0 break-words wrap-anywhere text-sm"
                  >
                    <p className="font-medium">{text}</p>
                    {metric && <p className="text-muted">{metric}</p>}
                    <div className="flex flex-wrap gap-2">
                      {source && <Badge wrap>{source}</Badge>}
                      {responsibility && <Badge wrap>{responsibility}</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>No business objectives yet.</EmptyNote>
            )}
          </section>
        </>
      )}
    </Card>
  );
}
