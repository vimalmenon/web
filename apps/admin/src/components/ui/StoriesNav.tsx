import {
  ClipboardList,
  History,
  Layers3,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { TabLinks } from './index';

const tabs = [
  { label: 'Backlog', to: '/stories/backlog', icon: ClipboardList },
  { label: 'Grooming', to: '/stories/grooming', icon: Sparkles },
  { label: 'Create Story', to: '/stories/create', icon: Wand2 },
  { label: 'QA Review', to: '/stories/qa-review', icon: ShieldCheck },
  { label: 'Epics', to: '/stories/epics', icon: Layers3 },
  { label: 'Readiness', to: '/stories/readiness', icon: ListChecks },
  { label: 'Retro', to: '/stories/retro', icon: History },
];

export function StoriesNav() {
  return (
    <div className="sticky top-14 z-20 mb-4 bg-background">
      <TabLinks aria-label="Story pages" options={tabs} />
    </div>
  );
}
