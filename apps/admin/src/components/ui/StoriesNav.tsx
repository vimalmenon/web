import {
  ClipboardList,
  History,
  Layers3,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  Wand2,
} from 'lucide-react';
import { STORY_STATE } from '../../lib/po';
import { TabLinks } from './index';

const tabs = [
  { label: STORY_STATE.BACKLOG, to: '/stories/backlog', icon: ClipboardList },
  { label: STORY_STATE.GROOMING, to: '/stories/grooming', icon: Sparkles },
  { label: 'Create Story', to: '/stories/create', icon: Wand2 },
  { label: 'QA Review', to: '/stories/qa-review', icon: ShieldCheck },
  { label: 'Epics', to: '/work/stories/epics', icon: Layers3 },
  { label: 'Readiness', to: '/stories/readiness', icon: ListChecks },
  { label: 'Retro', to: '/stories/retro', icon: History },
  { label: 'Burndown', to: '/work/stories/burndown', icon: TrendingDown },
  { label: 'Improvements', to: '/work/stories/improvements', icon: Lightbulb },
];

export function StoriesNav() {
  return (
    <div className="sticky top-14 z-20 mb-4 bg-background">
      <TabLinks aria-label="Story pages" options={tabs} />
    </div>
  );
}
