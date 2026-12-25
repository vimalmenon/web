import { ShieldCheck, FileCheck, Bug, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AdminPageShell, Badge, Card } from '../components/ui';
import { useActiveProfile } from '../lib/activeProfile';
import { profileLabel } from '../lib/profileLabels';

const responsibilities = [
  {
    icon: FileCheck,
    title: 'Acceptance Criteria Review',
    description: 'Validate stories meet acceptance criteria before deployment',
  },
  {
    icon: Bug,
    title: 'Regression Testing',
    description: 'Identify and document regression risks across features',
  },
  {
    icon: CheckCircle2,
    title: 'Quality Gates',
    description: 'Enforce quality standards and testing requirements',
  },
  {
    icon: AlertTriangle,
    title: 'Risk Assessment',
    description: 'Evaluate and communicate quality risks to stakeholders',
  },
];

const keyResponsibilities = [
  'Review user stories for testability and acceptance criteria clarity',
  'Design and execute test plans for new features',
  'Perform regression testing before releases',
  'Document bugs and track resolution',
  'Collaborate with Code Analyst on test coverage',
  'Validate deployments meet quality standards',
  'Report quality metrics and trends',
  'Maintain test documentation and procedures',
];

const collaborationPoints = [
  {
    role: 'Product Owner',
    interaction: 'Clarify acceptance criteria and priority',
  },
  {
    role: 'Code Analyst',
    interaction: 'Review test coverage and coordinate bug fixes',
  },
  {
    role: 'Oracle',
    interaction: 'Align quality standards with strategic decisions',
  },
  {
    role: 'SEO Agent',
    interaction: 'Validate SEO changes do not break functionality',
  },
];

export default function QualityAnalystPage() {
  const { profiles, activeProfile, loading } = useActiveProfile();

  const profileOptions = [
    { value: '', label: 'All profiles' },
    ...profiles.map((p) => ({ value: p.name, label: profileLabel(p.name, profiles) })),
  ];

  return (
    <AdminPageShell
      title="Quality Analyst"
      description="Quality assurance, testing, and regression risk management for the team."
      relatedLinks={[
        { to: '/stories/qa-review', label: 'QA Review Queue' },
        { to: '/team', label: 'Team Overview' },
      ]}
      actions={
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor="qa-profile"
            className="text-xs font-medium text-muted break-words whitespace-pre-wrap"
          >
            Profile
          </label>
          <select
            id="qa-profile"
            aria-label="Active profile"
            value={activeProfile}
            onChange={(e) => {
              const setter = profiles.find((p) => p.name === e.target.value);
              if (setter) {
                // Profile switching would be handled by ActiveProfileProvider
              }
            }}
            disabled={loading || profiles.length === 0}
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm sm:w-56"
          >
            {profileOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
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
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-semibold">Role Overview</h2>
              <p className="mt-2 break-words text-sm text-muted whitespace-pre-wrap">
                The Quality Analyst ensures that all delivered work meets acceptance criteria and
                quality standards. This role focuses on preventing regressions, validating test
                coverage, and maintaining confidence in releases across all profiles.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="warning">QA & Review</Badge>
                <Badge tone="neutral">Reports to Product Owner</Badge>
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
            {keyResponsibilities.map((task) => (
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
