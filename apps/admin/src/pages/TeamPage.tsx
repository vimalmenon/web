import {
  Bot,
  Brain,
  ClipboardList,
  Code2,
  FileText,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { AdminPageShell, Select } from '../components/ui';
import TeamOrgChart from '../components/TeamOrgChart';
import { useActiveProfile } from '../lib/activeProfile';
import { profileLabel } from '../lib/profileLabels';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  description: string;
  to: string;
  icon: LucideIcon;
  tone: 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger';
  reportsTo?: string;
}

const TEAM_MEMBERS: readonly TeamMember[] = [
  {
    id: 'product-owner',
    name: 'Product Owner',
    role: 'Strategy & Backlog',
    description: 'Owns the roadmap, prioritises stories, and aligns features with goals.',
    to: '/team/product-owner/overview',
    icon: ClipboardList,
    tone: 'primary',
  },
  {
    id: 'oracle',
    name: 'Oracle',
    role: 'Strategic Advisor',
    description: 'Long-horizon reasoning, scope decisions, and cross-agent coordination.',
    to: '/team/oracle',
    icon: Sparkles,
    tone: 'info',
    reportsTo: 'product-owner',
  },
  {
    id: 'code-analyst',
    name: 'Code Analyst (Apollo)',
    role: 'Engineering',
    description: 'Reviews code, refactors modules, and ships implementation work.',
    to: '/team/code-analyst',
    icon: Code2,
    tone: 'success',
    reportsTo: 'product-owner',
  },
  {
    id: 'quality-analyst',
    name: 'Quality Analyst',
    role: 'QA & Review',
    description: 'Reviews stories for acceptance criteria and regression risk.',
    to: '/team/quality-analyst',
    icon: ShieldCheck,
    tone: 'warning',
    reportsTo: 'product-owner',
  },
  {
    id: 'seo-agent',
    name: 'SEO Agent',
    role: 'Search & Discovery',
    description: 'Analyses site structure and suggests SEO improvements.',
    to: '/team/seo-agent',
    icon: Search,
    tone: 'neutral',
    reportsTo: 'product-owner',
  },
  {
    id: 'ux-designer',
    name: 'UX Designer',
    role: 'Design',
    description: 'Shapes the interface, reviews flows, and keeps the experience coherent.',
    to: '/ux-designer',
    icon: PenTool,
    tone: 'info',
    reportsTo: 'product-owner',
  },
  {
    id: 'content-strategist',
    name: 'Content Strategist',
    role: 'Content & Messaging',
    description: 'Drafts copy, blog posts, and keeps the voice consistent.',
    to: '/content-strategy',
    icon: FileText,
    tone: 'neutral',
    reportsTo: 'product-owner',
  },
  {
    id: 'apollo',
    name: 'Apollo',
    role: 'Execution Agent',
    description: 'Hands-on engineering partner for large implementation tasks.',
    to: '/team/apollo',
    icon: Bot,
    tone: 'success',
    reportsTo: 'code-analyst',
  },
  {
    id: 'sophia',
    name: 'Sophia',
    role: 'Q&A Assistant',
    description: 'Answers questions about the platform, stories, and architecture.',
    to: '/sophia-qa',
    icon: Brain,
    tone: 'primary',
    reportsTo: 'product-owner',
  },
];

export default function TeamPage() {
  const { profiles, activeProfile, setActiveProfile, loading } = useActiveProfile();

  const profileOptions = [
    { value: '', label: 'All profiles' },
    ...profiles.map((p) => ({ value: p.name, label: profileLabel(p.name, profiles) })),
  ];

  const members = TEAM_MEMBERS;

  return (
    <AdminPageShell
      title="Team"
      description="Org chart of the autonomous agents and the profiles that scope their work."
      relatedLinks={[]}
      actions={
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor="team-profile"
            className="text-xs font-medium text-muted break-words whitespace-pre-wrap"
          >
            Profile
          </label>
          <Select
            id="team-profile"
            aria-label="Active profile"
            value={activeProfile}
            onChange={(value) => setActiveProfile(value)}
            options={profileOptions}
            disabled={loading || profiles.length === 0}
            className="w-full sm:w-56"
          />
        </div>
      }
    >
      <section aria-labelledby="team-org-chart" className="mt-6">
        <h2 id="team-org-chart" className="sr-only">
          Organisation chart
        </h2>
        <TeamOrgChart members={members} />
      </section>
    </AdminPageShell>
  );
}
