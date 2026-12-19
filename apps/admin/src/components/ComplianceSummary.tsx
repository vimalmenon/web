import { useCallback, useEffect, useState } from 'react';
import { getStoryStructureCompliance, type StoryStructureCompliance } from '../lib/helios';
import { Badge, Card, ErrorNote, Skeleton } from './ui';

const checks = [
  { key: 'missing_acceptance_criteria', label: 'Missing acceptance criteria' },
  { key: 'unparented', label: 'Unparented stories' },
] as const;

export function ComplianceSummary() {
  const [data, setData] = useState<StoryStructureCompliance | 'unknown' | null>(null);

  const reload = useCallback(async () => {
    setData(null);
    setData(await getStoryStructureCompliance());
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <section className="mt-6 min-w-0" aria-labelledby="structure-compliance-heading">
      <h2
        id="structure-compliance-heading"
        className="break-words text-lg font-semibold sm:text-xl"
      >
        Story structure compliance
      </h2>
      <p className="mt-1 break-words text-sm text-muted">
        See how many stories are missing acceptance criteria or a parent story.
      </p>
      {data === null ? (
        <Card className="mt-3">
          <Skeleton rows={2} label="Loading story structure compliance" />
        </Card>
      ) : data === 'unknown' ? (
        <div className="mt-3">
          <ErrorNote onRetry={() => void reload()}>
            Story structure compliance is unavailable.
          </ErrorNote>
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Card as="div" className="min-w-0 space-y-1 break-words">
              <h3 className="text-sm font-medium">Stories checked</h3>
              <strong>{data.total}</strong>
            </Card>
            {checks.map(({ key, label }) => (
              <Card key={key} as="div" className="min-w-0 space-y-1 break-words">
                <h3 className="text-sm font-medium">{label}</h3>
                <Badge tone={data[key] > 0 ? 'warning' : 'neutral'}>{data[key]}</Badge>
              </Card>
            ))}
          </div>
          <Card className="mt-3" as="div">
            <div className="mt-3 overflow-x-auto">
              <table className="w-full break-words text-left text-sm">
                <caption className="sr-only">Compliance detail</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="pb-2 pr-3">
                      Check
                    </th>
                    <th scope="col" className="pb-2">
                      Stories affected
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {checks.map(({ key, label }) => (
                    <tr key={key}>
                      <th scope="row" className="pt-2 pr-3 font-medium">
                        {label}
                      </th>
                      <td className="pt-2">{data[key]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </section>
  );
}

export default ComplianceSummary;
