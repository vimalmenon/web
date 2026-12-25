import { Bot, Hammer, ListChecks, Rocket, Wrench } from 'lucide-react';
import { AdminPageShell, Badge, Card, Select } from '../components/ui';
import { useActiveProfile } from '../lib/activeProfile';
import { profileLabel } from '../lib/profileLabels';

const responsibilities = [
  {
    icon: Hammer,
    title: 'Implementation',
    description: 'Turns approved stories into working, tested code changes.',
  },
  {
    icon: Wrench,
    title: 'Build & Tooling',
    description: 'Keeps builds, tests, and local verification green before shipping.',
  },
  {
    icon: ListChecks,
    title: 'Execution Discipline',
    description: 'Works one task at a time and verifies every deliverable end to end.',
  },
  {
    icon: Rocket,
    title: 'Delivery',
    description: 'Opens pull requests with honest CI state and self-corrects on failure.',
  },
];

const keyTasks = [
  'Implement stories picked by the Product Owner to the acceptance criteria',
  'Follow the Code Analyst implementation approach and affected-file list',
  'Run build, lint, and tests locally before pushing',
  'Open pull requests with a clear change summary and CI state',
  'Fix failing CI until the branch is green before moving on',
  'Record reusable workflows as skills for future runs',
  'Keep the working tree clean and one story per branch',
  'Report blockers honestly instead of fabricating results',
];

const collaborationPoints = [
  {
    role: 'Code Analyst',
    interaction: 'Receives implementation approach and affected files before coding',
  },
  {
    role: 'Product Owner',
    interaction: 'Confirms scope, acceptance criteria, and priority',
  },
  {
    role: 'Quality Analyst',
    interaction: 'Provides clickable evidence and CI state for QA sign-off',
  },
  {
    role: 'Oracle',
    interaction: 'Aligns execution decisions with strategic guidance',
  },
];

export default function ApolloPage() {
  const { profiles, activeProfile, setActiveProfile, loading } = useActiveProfile();

  const profileOptions = [
    { value: '', label: 'All profiles' },
    ...profiles.map((p) => ({ value: p.name, label: profileLabel(p.name, profiles) })),
  ];

  return (
    <AdminPageShell
      title="Apollo"
      description="Hands-on execution agent that ships implementation work across the platform."
      relatedLinks={[
        { to: '/team/code-analyst', label: 'Code Analyst' },
        { to: '/team', label: 'Team Overview' },
      ]}
      actions={
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor="apollo-profile"
            className="text-xs font-medium text-muted break-words whitespace-pre-wrap"
          >
            Profile
          </label>
          <Select
            id="apollo-profile"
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
      <div className="space-y-6">
        {/* Introduction */}
        <Card as="section">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-muted"
            >
              <Bot className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Role Overview</h2>
              <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
                Apollo is the team&apos;s execution agent. It takes implementation-ready stories and
                ships them as working, tested pull requests — running local checks, verifying
                outcomes, and keeping CI green before handing work back for review.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="success">Execution Agent</Badge>
                <Badge tone="neutral">Reports to Code Analyst</Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* Core Responsibilities */}
        <Card as="section">
          <h2 className="text-lg font-semibold">Core Responsibilities</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {responsibilities.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-lg border border-border bg-surface/40 p-3">
                  <div className="flex items-start gap-2">
                    <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-medium">{item.title}</h3>
                      <p className="mt-1 break-words text-sm text-muted whitespace-pre-wrap">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Key Tasks */}
        <Card as="section">
          <h2 className="text-lg font-semibold">Key Tasks</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {keyTasks.map((task) => (
              <li key={task} className="flex items-start gap-2 break-words">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                />
                <span className="break-words text-muted whitespace-pre-wrap">{task}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Collaboration */}
        <Card as="section">
          <h2 className="text-lg font-semibold">Collaboration</h2>
          <div className="mt-3 space-y-2">
            {collaborationPoints.map((point) => (
              <div
                key={point.role}
                className="flex flex-col gap-1 rounded-lg border border-border p-3 sm:flex-row sm:items-center sm:gap-3"
              >
                <span className="break-words font-medium">{point.role}</span>
                <span className="break-words text-sm text-muted whitespace-pre-wrap">
                  {point.interaction}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminPageShell>
  );
}
