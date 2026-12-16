import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, ErrorNote } from './ui';
import { lintStoryDraft, REQUIRED_SECTIONS, TEMPLATE_GUIDANCE_URL } from '../lib/storyLinter';
import type {
  LinterIssue,
  SectionResult,
  StoryDraftInput,
  StoryLintResult,
  VagueMatch,
} from '../lib/storyLinter';

function HighlightedText({ text, matches }: { text: string; matches: VagueMatch[] }) {
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  matches.forEach((match, index) => {
    parts.push(text.slice(cursor, match.index));
    parts.push(
      <mark
        key={`${match.index}-${index}`}
        className="rounded bg-warning/20 px-0.5 font-medium text-foreground underline decoration-warning decoration-2"
      >
        {text.slice(match.index, match.index + match.length)}
      </mark>
    );
    cursor = match.index + match.length;
  });
  parts.push(text.slice(cursor));
  return <p className="whitespace-pre-wrap break-words text-xs text-foreground">{parts}</p>;
}

function MissingIssue({ issue, section }: { issue: LinterIssue; section: string }) {
  return (
    <>
      <p className="text-xs break-words text-danger">{issue.message}</p>
      <p className="text-xs break-words text-muted">{issue.hint}</p>
      <Link
        to={issue.guidanceUrl ?? TEMPLATE_GUIDANCE_URL}
        aria-label={`View template guidance for ${section}`}
        className="inline-flex min-h-11 items-center text-xs underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        Template guidance
      </Link>
    </>
  );
}

export default function StoryLinterPanel({
  draft,
  lint = lintStoryDraft,
  className = '',
}: {
  draft: StoryDraftInput;
  lint?: (draft: StoryDraftInput) => StoryLintResult;
  className?: string;
}) {
  let result: StoryLintResult | null = null;
  try {
    result = lint(draft);
  } catch {
    result = null;
  }

  return (
    <Card className={`min-w-0 w-full ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck aria-hidden className="h-4 w-4 text-primary" />
          Story conformance
        </h4>
        {result && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={result.issueCount === 0 ? 'success' : 'danger'}>
              {result.issueCount} issue{result.issueCount === 1 ? '' : 's'}
            </Badge>
            <Link
              to={TEMPLATE_GUIDANCE_URL}
              className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:min-h-0"
            >
              View template guidance
            </Link>
          </div>
        )}
      </div>
      {!result ? (
        <ErrorNote>Story linter is unavailable — you can still submit this draft.</ErrorNote>
      ) : (
        <>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {REQUIRED_SECTIONS.map((section) => {
              const sectionResult = result.sections.find(
                (item) => item.section === section
              ) as SectionResult;
              const missingIssue = sectionResult.issues.find(
                (issue) => issue.code === 'missing-section'
              );
              const vagueIssues = sectionResult.issues.filter(
                (issue) => issue.code === 'vague-phrase'
              );
              return (
                <li
                  key={sectionResult.section}
                  className="min-w-0 w-full break-words rounded border border-border bg-surface p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 break-words text-xs font-medium text-foreground">
                      {sectionResult.section}
                    </span>
                    <Badge tone={sectionResult.status === 'pass' ? 'success' : 'danger'}>
                      {sectionResult.status === 'pass' ? 'Pass' : 'Fail'}
                    </Badge>
                    {sectionResult.status === 'pass' ? (
                      <CheckCircle2 aria-hidden className="h-4 w-4 text-success-dark" />
                    ) : (
                      <AlertTriangle aria-hidden className="h-4 w-4 text-danger" />
                    )}
                  </div>
                  {missingIssue && (
                    <div className="mt-2 space-y-1">
                      <MissingIssue issue={missingIssue} section={section} />
                    </div>
                  )}
                  {section === 'Acceptance Criteria' && result.vagueMatches.length > 0 && (
                    <>
                      <div className="mt-2">
                        <HighlightedText
                          text={result.acceptanceCriteriaText}
                          matches={result.vagueMatches}
                        />
                      </div>
                      <ul className="mt-2 space-y-2">
                        {vagueIssues.map((issue, index) => (
                          <li
                            key={`${issue.phrase}-${index}`}
                            className="flex min-w-0 items-start gap-2 text-xs break-words text-muted"
                          >
                            <AlertTriangle
                              aria-hidden
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning"
                            />
                            <span className="min-w-0 break-words">
                              <Badge tone="warning">Vague phrase</Badge>{' '}
                              {`"${issue.phrase}" — Suggested rewrite: ${issue.suggestion}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {result.conformant ? (
            <p className="mt-2 text-xs text-success-dark">
              All required sections are present and acceptance criteria are testable.
            </p>
          ) : (
            <p className="mt-2 text-xs text-muted">
              You can still submit — resolve these hints when ready.
            </p>
          )}
        </>
      )}
    </Card>
  );
}
