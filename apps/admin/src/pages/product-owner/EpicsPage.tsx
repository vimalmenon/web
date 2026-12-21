import { GitBranch, Map } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, PONav, Tabs, type TabOption } from '../../components/ui';
import RoadmapPage from '../RoadmapPage';
import TraceabilityPage from '../TraceabilityPage';

type EpicsTab = 'plan' | 'dependency';

const TAB_OPTIONS: readonly TabOption<EpicsTab>[] = [
  { value: 'plan', label: 'Plan', icon: Map },
  { value: 'dependency', label: 'Dependency', icon: GitBranch },
];

export default function EpicsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: EpicsTab = searchParams.get('tab') === 'dependency' ? 'dependency' : 'plan';

  return (
    <div className="mx-auto w-full min-w-0">
      <PONav />
      <PageHeader
        title="Epics"
        description="Track epic progress and see how stories, blockers, and shared infrastructure fit together."
      />
      <Tabs
        aria-label="Epic views"
        options={TAB_OPTIONS}
        value={tab}
        onValueChange={(nextTab) => {
          if (searchParams.get('tab') === nextTab) return;

          const nextParams = new URLSearchParams(searchParams);
          nextParams.set('tab', nextTab);
          setSearchParams(nextParams, { replace: true });
        }}
        className="mb-4"
        wrap
      />
      <div
        id="epics-panel-plan"
        role="tabpanel"
        aria-label="Plan"
        className="min-w-0"
        hidden={tab !== 'plan'}
      >
        <RoadmapPage embedded />
      </div>
      <div
        id="epics-panel-dependency"
        role="tabpanel"
        aria-label="Dependency"
        className="min-w-0"
        hidden={tab !== 'dependency'}
      >
        <TraceabilityPage embedded />
      </div>
    </div>
  );
}
