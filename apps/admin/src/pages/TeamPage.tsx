import { Link } from 'react-router-dom';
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
import { Badge, Card, PageHeader, Select } from '../components/ui';
import { useActiveProfile } from '../lib/activeProfile';
import { profileLabel } from '../lib/profileLabels';

interface TeamMember {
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
    to: '/stories/qa-review',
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
    to: '/team/code-analyst',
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
    <>
      <PageHeader
        title="Team"
        description="Org chart of the autonomous agents and the profiles that scope their work."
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
      />

      <section aria-labelledby="team-org-chart" className="mt-6">
        <h2 id="team-org-chart" className="sr-only">
          Organisation chart
        </h2>

        {/* Leadership row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {members
            .filter((m) => !m.reportsTo)
            .map((member) => (
              <MemberCard key={member.id} member={member} />
            ))}
        </div>

        {/* Reports row */}
        <div className="mt-8">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted break-words whitespace-pre-wrap">
            Reports to Product Owner
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members
              .filter((m) => m.reportsTo === 'product-owner')
              .map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
          </div>
        </div>

        {/* Sub-reports */}
        <div className="mt-8">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted break-words whitespace-pre-wrap">
            Engineering sub-team
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {members
              .filter((m) => m.reportsTo && m.reportsTo !== 'product-owner')
              .map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
          </div>
        </div>
      </section>
    </>
  );
}

function MemberCard({ member }: { member: TeamMember }) {
  const Icon = member.icon;
  return (
    <Link
      to={member.to}
      className="group block min-w-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Card className="h-full transition-colors group-hover:border-primary">
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted"
          >
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="min-w-0 truncate text-sm font-semibold text-foreground break-words">
                {member.name}
              </span>
              <Badge tone={member.tone}>{member.role}</Badge>
            </div>
            <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
              {member.description}
            </p>
            <span className="mt-2 inline-block text-xs font-medium text-primary break-words whitespace-pre-wrap">
              Open profile →
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
