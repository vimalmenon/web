export const REQUIRED_SECTIONS = [
  'Context',
  'Acceptance Criteria',
  'Test Plan',
  'Definition of Done',
  'Dependencies',
] as const;

export type RequiredSection = (typeof REQUIRED_SECTIONS)[number];

export const TEMPLATE_GUIDANCE_URL = '/wiki?article=pm-story-template';

export interface VaguePhraseRule {
  phrase: string;
  suggestion: string;
}

export const VAGUE_PHRASES: readonly VaguePhraseRule[] = [
  {
    phrase: 'works correctly',
    suggestion: "State the exact observable result (e.g. 'returns HTTP 200 with the saved value').",
  },
  {
    phrase: 'user-friendly',
    suggestion:
      "Name the observable usability criterion (e.g. 'labels every control and supports keyboard navigation').",
  },
  {
    phrase: 'works as expected',
    suggestion:
      'Write the expected result explicitly (status code, rendered element, or stored value).',
  },
  {
    phrase: 'intuitive',
    suggestion: 'Describe the exact interaction (labels, focus order, copy) a tester can observe.',
  },
  {
    phrase: 'easy to use',
    suggestion: 'State the concrete step count or labels a tester can verify.',
  },
  {
    phrase: 'properly',
    suggestion: 'Specify the exact behavior and how a test observes it.',
  },
  {
    phrase: 'correctly',
    suggestion: 'State the exact expected output a test can assert.',
  },
  {
    phrase: 'fast',
    suggestion: "Add a measurable threshold (e.g. 'responds within 200 ms').",
  },
  {
    phrase: 'seamless',
    suggestion: 'Name the observable handoff behavior a tester can verify.',
  },
  {
    phrase: 'robust',
    suggestion: 'List the specific failure case and expected handling.',
  },
] as const;

export interface StoryDraftInput {
  title?: string;
  description: string;
  acceptanceCriteria?: string;
}

export interface VagueMatch {
  phrase: string;
  suggestion: string;
  index: number;
  length: number;
}

export interface LinterIssue {
  code: 'missing-section' | 'vague-phrase';
  section: RequiredSection;
  message: string;
  hint: string;
  guidanceUrl?: string;
  phrase?: string;
  suggestion?: string;
}

export interface SectionResult {
  section: RequiredSection;
  status: 'pass' | 'fail';
  present: boolean;
  content: string;
  issues: LinterIssue[];
}

export interface StoryLintResult {
  sections: SectionResult[];
  issues: LinterIssue[];
  issueCount: number;
  conformant: boolean;
  guidanceUrl: string;
  acceptanceCriteriaText: string;
  vagueMatches: VagueMatch[];
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function findVaguePhrases(text: string): VagueMatch[] {
  const matches = VAGUE_PHRASES.flatMap((rule) => {
    const pattern = rule.phrase.split(/\s+/).map(escapeRegex).join('\\s+');
    const regex = new RegExp(`(?<!\\w)${pattern}(?!\\w)`, 'gi');
    return Array.from(text.matchAll(regex), (match) => ({
      phrase: match[0],
      suggestion: rule.suggestion,
      index: match.index ?? 0,
      length: match[0].length,
    }));
  }).sort((a, b) => a.index - b.index || b.length - a.length);

  const selected: VagueMatch[] = [];
  for (const match of matches) {
    if (
      selected.every((selectedMatch) => {
        const selectedEnd = selectedMatch.index + selectedMatch.length;
        const matchEnd = match.index + match.length;
        return matchEnd <= selectedMatch.index || match.index >= selectedEnd;
      })
    ) {
      selected.push(match);
    }
  }
  return selected;
}

export function normalizeSectionName(label: string): RequiredSection | null {
  const normalized = label
    .trim()
    .replace(/^#{1,6}\s+/, '')
    .replace(/^\d+\s*(?:[.)-]\s*|-\s*)/, '')
    .replace(/:\s*$/, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
  return REQUIRED_SECTIONS.find((section) => section.toLowerCase() === normalized) ?? null;
}

export function parseStorySections(description: string): Partial<Record<RequiredSection, string>> {
  const sections: Partial<Record<RequiredSection, string[]>> = {};
  let current: RequiredSection | null = null;

  for (const rawLine of description.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    const markdownHeading = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
    const boldLabel = line.match(/^\*\*(.+?)\*\*\s*:?\s*(.*)$/);
    const plainLabel = line.match(/^([^:\n]+):(?:\s*(.*))?$/);
    const heading = markdownHeading ?? boldLabel ?? plainLabel;

    if (heading) {
      const label = markdownHeading ? (markdownHeading[1] ?? '') : (heading[1] ?? '');
      current = normalizeSectionName(label);
      if (current) {
        const sectionLines = sections[current] ?? [];
        sections[current] = sectionLines;
        const inlineContent = markdownHeading ? '' : (heading[2] ?? '');
        if (inlineContent.trim()) sectionLines.push(inlineContent.trim());
      }
      continue;
    }

    if (current) (sections[current] ??= []).push(rawLine);
  }

  return Object.fromEntries(
    Object.entries(sections)
      .map(([section, lines]) => [section, lines.join('\n').trim()])
      .filter(([, content]) => Boolean(content))
  ) as Partial<Record<RequiredSection, string>>;
}

export function lintStoryDraft(draft: StoryDraftInput): StoryLintResult {
  const parsed = parseStorySections(draft.description);
  const acceptanceCriteriaText = [parsed['Acceptance Criteria'], draft.acceptanceCriteria]
    .filter(Boolean)
    .join('\n')
    .trim();
  const issues: LinterIssue[] = [];
  const sections = REQUIRED_SECTIONS.map((section, index) => {
    const content =
      section === 'Acceptance Criteria' ? acceptanceCriteriaText : (parsed[section] ?? '');
    const sectionIssues: LinterIssue[] = [];

    if (!content) {
      sectionIssues.push({
        code: 'missing-section',
        section,
        message: `Missing required section: ${section}`,
        hint: `Add a "## ${index + 1}. ${section}" heading with content to the story draft.`,
        guidanceUrl: TEMPLATE_GUIDANCE_URL,
      });
    } else if (section === 'Acceptance Criteria') {
      for (const match of findVaguePhrases(content)) {
        sectionIssues.push({
          code: 'vague-phrase',
          section,
          message: `Vague phrase "${match.phrase}": use an observable check. Suggested rewrite: ${match.suggestion}`,
          hint: match.suggestion,
          phrase: match.phrase,
          suggestion: match.suggestion,
        });
      }
    }

    issues.push(...sectionIssues);
    return {
      section,
      status: sectionIssues.length ? ('fail' as const) : ('pass' as const),
      present: Boolean(content),
      content,
      issues: sectionIssues,
    };
  });
  const vagueMatches = findVaguePhrases(acceptanceCriteriaText);

  return {
    sections,
    issues,
    issueCount: issues.length,
    conformant: issues.length === 0,
    guidanceUrl: TEMPLATE_GUIDANCE_URL,
    acceptanceCriteriaText,
    vagueMatches,
  };
}
