import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { profileLabel } from '../lib/profileLabels';
import { Badge, Button, Card, ClearableInput, EmptyNote, ErrorNote, Select, Skeleton } from './ui';
import { deriveFocusAreas } from '../lib/oracle';
import { useFocusManagement } from './useFocusManagement';

interface FocusManagementProps {
  profiles?: { name: string; label?: string }[];
  activeProfile?: string;
}

export default function FocusManagement({ profiles = [], activeProfile }: FocusManagementProps) {
  const {
    setChosenProfile,
    selectedProfile,
    loading,
    busy,
    focuses,
    active,
    features,
    inherited,
    version,
    fallback,
    error,
    mutation,
    confirmingDelete,
    setConfirmingDelete,
    confirmingClear,
    setConfirmingClear,
    name,
    setName,
    feature,
    setFeature,
    featureCatalog,
    mutate,
    activate,
    remove,
    clear,
    add,
    similarFocus,
  } = useFocusManagement({ profiles, activeProfile });

  return (
    <Card as="section">
      <div className="flex flex-wrap items-center gap-2">
        <SlidersHorizontal aria-hidden className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Focus areas (categories)</h3>
        {typeof version === 'number' && Number.isFinite(version) && <Badge>v{version}</Badge>}
      </div>

      <p className="mt-2 text-sm text-muted">
        Manage or derive focus areas from a profile&apos;s business intent to guide what the team
        targets next. Profiles without their own focus areas inherit the global fallback.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        {profiles.length > 0 && (
          <label className="block min-w-0">
            <span className="text-sm font-medium">Focus profile</span>
            <Select
              aria-label="Focus profile"
              value={selectedProfile}
              onChange={setChosenProfile}
              disabled={busy}
              options={profiles.map(({ name }) => ({
                value: name,
                label: profileLabel(name, profiles),
              }))}
              className="mt-1 w-full"
            />
          </label>
        )}
        <Button
          type="button"
          variant="outline"
          aria-busy={mutation === 'derive'}
          disabled={busy}
          onClick={() => void mutate('derive', () => deriveFocusAreas(selectedProfile))}
          className="min-h-11 w-full sm:w-auto"
        >
          {mutation === 'derive' ? 'Deriving…' : 'Derive from business intent'}
        </Button>
      </div>

      {inherited && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone="neutral">
            Global fallback{fallback ? ` (${fallback.focuses.length})` : ''}
          </Badge>
          <p className="text-sm text-muted">
            Using the global fallback focus areas. Add or derive profile-specific focuses to
            override.
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      <div className="mt-4">
        {loading ? (
          <Skeleton rows={3} />
        ) : focuses.length === 0 ? (
          <EmptyNote>No focus areas yet.</EmptyNote>
        ) : (
          <div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {focuses.map((focusName) => {
                const mappedFeature = features?.[focusName];

                return (
                  <div
                    key={focusName}
                    className={`flex min-w-0 flex-wrap items-center rounded-lg border bg-surface ${
                      active === focusName ? 'border-primary' : 'border-border'
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={active === focusName}
                      disabled={busy}
                      onClick={() => activate(focusName)}
                      className="min-h-11 min-w-0 basis-full whitespace-normal break-words rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {focusName}
                    </button>
                    <Badge
                      tone={active === focusName ? 'success' : 'neutral'}
                      className="ml-3 mr-2 shrink-0"
                    >
                      {active === focusName ? 'Active' : 'Inactive'}
                    </Badge>
                    {mappedFeature ? (
                      <Badge className="mr-2 max-w-full break-words">{mappedFeature}</Badge>
                    ) : (
                      active === focusName && (
                        <Badge tone="warning" className="mr-2">
                          No feature mapped
                        </Badge>
                      )
                    )}
                    {!inherited && confirmingDelete === focusName ? (
                      <>
                        <button
                          type="button"
                          aria-label={`Confirm delete ${focusName}`}
                          disabled={busy}
                          onClick={(event) => remove(event, focusName)}
                          className="ml-auto mr-1 min-h-11 shrink-0 rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          aria-label={`Cancel delete ${focusName}`}
                          disabled={busy}
                          onClick={() => setConfirmingDelete(null)}
                          className="mr-1 min-h-11 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${focusName}`}
                        disabled={busy || inherited}
                        title={
                          inherited
                            ? 'Inherited from global fallback; add a profile focus first'
                            : undefined
                        }
                        onClick={() => setConfirmingDelete(focusName)}
                        className="ml-auto mr-1 min-h-11 shrink-0 rounded-lg p-2 text-muted transition-colors hover:bg-surface-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 aria-hidden className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {active && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={confirmingClear ? clear : () => setConfirmingClear(true)}
                  className={
                    confirmingClear
                      ? 'min-h-11 text-danger w-full sm:w-auto'
                      : 'min-h-11 w-full sm:w-auto'
                  }
                >
                  {mutation === 'clear'
                    ? 'Clearing…'
                    : confirmingClear
                      ? 'Confirm clear active focus?'
                      : 'Clear active focus'}
                </Button>
                {confirmingClear && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setConfirmingClear(false)}
                    className="min-h-11 w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={add}>
        <ClearableInput
          value={name}
          onChange={setName}
          placeholder="Add a focus area"
          aria-label="Focus area name"
          disabled={busy}
        />
        <Select
          aria-label="Focus feature (optional)"
          value={feature}
          onChange={setFeature}
          disabled={busy}
          options={[{ value: '', label: 'No feature (auto-detect)' }, ...featureCatalog]}
          className="w-full sm:w-auto"
        />
        <Button
          type="submit"
          variant="primary"
          disabled={busy}
          className="min-h-11 w-full shrink-0 sm:w-auto"
        >
          {mutation === 'add' ? 'Adding…' : 'Add'}
        </Button>
      </form>

      {similarFocus && (
        <p className="mt-2 text-sm text-muted">
          Similar to &apos;{similarFocus}&apos; — add anyway?
        </p>
      )}
    </Card>
  );
}
