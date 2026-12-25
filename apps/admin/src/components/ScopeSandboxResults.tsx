import { Badge, Card, EmptyNote } from './ui';
import type { SimulationResult } from '../lib/oracle';

export function ScopeSandboxResults({ diff }: { diff: NonNullable<SimulationResult['diff']> }) {
  return (
    <>
      <Card>
        <h3 className="text-lg font-semibold">Affected features</h3>
        {diff.features.added.length === 0 && diff.features.removed.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>No feature changes</EmptyNote>
          </div>
        ) : (
          <div className="mt-3 space-y-2 text-sm">
            {diff.features.added.map((feature) => (
              <div key={`added-${feature}`} className="flex flex-wrap items-center gap-2">
                <span aria-hidden>+</span>
                <span>Added</span>
                <Badge tone="success" className="break-words">
                  {feature}
                </Badge>
              </div>
            ))}
            {diff.features.removed.map((feature) => (
              <div key={`removed-${feature}`} className="flex flex-wrap items-center gap-2">
                <span aria-hidden>−</span>
                <span>Removed</span>
                <Badge tone="danger" className="break-words">
                  {feature}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">Affected stories</h3>
        {diff.stories.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>No affected stories</EmptyNote>
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {diff.stories.map((story) => (
              <div key={story.identifier} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="break-words font-medium">{story.identifier}</span>
                <span className="break-words">{story.title}</span>
                <Badge tone={story.effect === 'orphaned' ? 'danger' : 'warning'}>
                  {story.effect}
                </Badge>
              </div>
            ))}
          </div>
        )}
        <p className="mt-3 text-sm text-muted">
          {diff.orphaned_count} orphaned · {diff.reclassified_count} reclassified
        </p>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">Affected focus areas</h3>
        {diff.focus_areas.length === 0 ? (
          <div className="mt-3">
            <EmptyNote>No affected focus areas</EmptyNote>
          </div>
        ) : (
          <div className="mt-3 space-y-2 text-sm">
            {diff.focus_areas.map((area) => (
              <div key={area.name} className="flex flex-wrap items-center gap-2">
                <span className="break-words font-medium">{area.name}</span>
                {area.feature && <span className="break-words text-muted">({area.feature})</span>}
                <span>{area.effect}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
