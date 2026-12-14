import { Badge, Card, EmptyNote } from './ui';

export interface ScopeSnapshot {
  scope_text: string;
  in_scope: string[];
  out_of_scope: string[];
}

interface ScopeDiffViewProps {
  current: ScopeSnapshot;
  proposed: ScopeSnapshot;
}

function DifferenceBadge({
  item,
  changed,
  label,
  tone,
  symbol,
}: {
  item: string;
  changed: boolean;
  label: string;
  tone: 'danger' | 'success';
  symbol: string;
}) {
  return (
    <Badge tone={changed ? tone : 'neutral'} className="max-w-full whitespace-normal break-words">
      {item}
      {changed && (
        <>
          {' '}
          <span aria-hidden="true">{symbol}</span> {label}
        </>
      )}
    </Badge>
  );
}

function ScopeSection({
  label,
  items,
  changedItems,
  change,
}: {
  label: string;
  items: string[];
  changedItems: Set<string>;
  change: 'added' | 'removed';
}) {
  const isAdded = change === 'added';

  return (
    <section>
      <h4 className="text-xs font-medium text-muted">{label}</h4>
      {items.length > 0 ? (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <DifferenceBadge
              key={item}
              item={item}
              changed={changedItems.has(item)}
              label={isAdded ? 'Added' : 'Removed'}
              tone={isAdded ? 'success' : 'danger'}
              symbol={isAdded ? '+' : '−'}
            />
          ))}
        </div>
      ) : (
        <p className="mt-1 text-sm text-muted">None listed.</p>
      )}
    </section>
  );
}

function ScopeColumn({
  heading,
  snapshot,
  changedInScope,
  changedOutOfScope,
  textChanged,
  change,
}: {
  heading: string;
  snapshot: ScopeSnapshot;
  changedInScope: Set<string>;
  changedOutOfScope: Set<string>;
  textChanged: boolean;
  change: 'added' | 'removed';
}) {
  return (
    <div className="min-w-0 space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-semibold">{heading}</h4>
          {textChanged && <Badge tone="info">Modified</Badge>}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">{snapshot.scope_text}</p>
      </div>

      <ScopeSection
        label="In scope"
        items={snapshot.in_scope}
        changedItems={changedInScope}
        change={change}
      />
      <ScopeSection
        label="Out of scope"
        items={snapshot.out_of_scope}
        changedItems={changedOutOfScope}
        change={change}
      />
    </div>
  );
}

export default function ScopeDiffView({ current, proposed }: ScopeDiffViewProps) {
  const currentInScope = new Set(current.in_scope);
  const proposedInScope = new Set(proposed.in_scope);
  const currentOutOfScope = new Set(current.out_of_scope);
  const proposedOutOfScope = new Set(proposed.out_of_scope);

  const addedInScope = new Set(proposed.in_scope.filter((item) => !currentInScope.has(item)));
  const removedInScope = new Set(current.in_scope.filter((item) => !proposedInScope.has(item)));
  const addedOutOfScope = new Set(
    proposed.out_of_scope.filter((item) => !currentOutOfScope.has(item))
  );
  const removedOutOfScope = new Set(
    current.out_of_scope.filter((item) => !proposedOutOfScope.has(item))
  );
  const textChanged = current.scope_text !== proposed.scope_text;
  const hasChanges =
    textChanged ||
    addedInScope.size > 0 ||
    removedInScope.size > 0 ||
    addedOutOfScope.size > 0 ||
    removedOutOfScope.size > 0;

  return (
    <Card>
      <h3 className="text-lg font-semibold">Scope change — before / after</h3>

      {!hasChanges ? (
        <div className="mt-4">
          <EmptyNote>No changes</EmptyNote>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <ScopeColumn
            heading="Current scope"
            snapshot={current}
            changedInScope={removedInScope}
            changedOutOfScope={removedOutOfScope}
            textChanged={textChanged}
            change="removed"
          />
          <ScopeColumn
            heading="Proposed scope"
            snapshot={proposed}
            changedInScope={addedInScope}
            changedOutOfScope={addedOutOfScope}
            textChanged={textChanged}
            change="added"
          />
        </div>
      )}
    </Card>
  );
}
