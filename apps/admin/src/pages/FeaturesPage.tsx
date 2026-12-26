import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProfileScopeNotice } from '../components/ProfileScopeNotice';
import {
  Badge,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
} from '../components/ui';
import { FEATURE_STATUSES, getFeatures, statusTone } from '../lib/features';
import type { FeatureCatalogEntry } from '../lib/features';
import {
  filterFeaturesForProfile,
  usePageProfile,
  type PageProfileScope,
} from '../lib/profileScope';

export default function FeaturesPage() {
  const scope = usePageProfile();
  return <FeaturesCatalog key={scope.profile} scope={scope} />;
}

function FeaturesCatalog({ scope }: { scope: PageProfileScope }) {
  const { profile } = scope;
  const [features, setFeatures] = useState<FeatureCatalogEntry[] | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setFeatures(await getFeatures(profile));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const normalizedQuery = query.toLowerCase();
  const scopedFeatures = filterFeaturesForProfile(features ?? [], scope);
  const filteredFeatures = scopedFeatures.filter((feature) => {
    const matchesStatus = status === '' || feature.status === status;
    const matchesQuery =
      normalizedQuery === '' ||
      [feature.name, feature.key, feature.description, feature.owning_agent].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      );

    return matchesStatus && matchesQuery;
  });

  return (
    <div className="mx-auto min-w-0 w-full max-w-full">
      <PageHeader
        title="Features"
        description="Browse the feature catalog and its implementation progress."
      />
      <ProfileScopeNotice
        profile={profile}
        label={scope.label}
        mode={scope.error ? 'fallback' : 'all-profile'}
        note={scope.error ?? scope.notice}
      />

      {loading && !features ? (
        <Card className="mt-6">
          <Skeleton rows={6} />
        </Card>
      ) : error ? (
        <ErrorNote onRetry={() => void refresh()}>Could not load the feature catalog.</ErrorNote>
      ) : !features || features.length === 0 ? (
        <EmptyNote>No features recorded yet.</EmptyNote>
      ) : scopedFeatures.length === 0 ? (
        <EmptyNote>No features for {scope.label} yet.</EmptyNote>
      ) : (
        <>
          <div className="mb-4 flex min-w-0 w-full flex-col gap-2 sm:flex-row sm:items-center">
            <ClearableInput
              value={query}
              onChange={setQuery}
              placeholder="Search features"
              aria-label="Search features"
              className="min-w-0 w-full"
            />
            <Select
              value={status}
              onChange={setStatus}
              options={[{ value: '', label: 'All statuses' }, ...FEATURE_STATUSES]}
              aria-label="Filter by status"
              className="min-w-0 min-h-11 w-full sm:w-auto"
            />
          </div>

          {filteredFeatures.length === 0 ? (
            <EmptyNote>No features match the current filters.</EmptyNote>
          ) : (
            <div className="grid min-w-0 w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredFeatures.map((feature) => {
                const percentage =
                  feature.total > 0
                    ? Math.min(100, Math.max(0, (feature.done / feature.total) * 100))
                    : 0;

                return (
                  <Card key={feature.key} className="min-w-0 w-full">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <h3 className="min-w-0 flex-1 break-words wrap-anywhere text-sm font-semibold text-foreground">
                        {feature.name}
                      </h3>
                      <Badge tone={statusTone(feature.status)}>{feature.status}</Badge>
                    </div>

                    <p className="mt-2 break-words text-sm text-muted">{feature.description}</p>

                    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="break-words">Owning agent: {feature.owning_agent}</span>
                      {feature.docs_title && (
                        <Link className="text-primary hover:underline" to="/wiki">
                          Docs
                        </Link>
                      )}
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span>
                          {feature.done} of {feature.total} complete
                        </span>
                        <span>{Math.round(percentage)}%</span>
                      </div>

                      <div
                        role="progressbar"
                        aria-label={`${feature.name} completion`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={percentage}
                        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted"
                      >
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5">
                      <span className="text-xs font-medium text-muted">Routes</span>
                      {feature.routes.map((route) => (
                        <Link
                          key={route}
                          to={route}
                          className="max-w-full break-words rounded-full border border-border px-2 py-0.5 text-xs text-primary hover:bg-surface-muted"
                        >
                          {route}
                        </Link>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
