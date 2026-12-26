import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DESIGN_TOKENS = {
  colors: [
    'primary',
    'secondary',
    'accent',
    'success',
    'success-dark',
    'warning',
    'danger',
    'muted',
    'foreground',
    'background',
  ],
  spacing: ['1', '1.5', '2', '2.5', '3', '3.5', '4', '5', '6', '8', '10', '12', '16', '20', '24'],
  typography: ['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl'],
  radius: ['none', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', 'full', 'card'],
  shadows: ['sm', 'md', 'lg', 'xl', '2xl', 'none'],
  transitions: ['transition', 'transition-colors', 'transition-transform', 'transition-opacity'],
};

// Hardcoded Tailwind palette colors must be replaced with design tokens
// (text-danger, bg-warning/10, text-muted, etc.).
const HARDCODED_COLORS = [
  'red',
  'orange',
  'amber',
  'yellow',
  'lime',
  'green',
  'emerald',
  'teal',
  'cyan',
  'sky',
  'blue',
  'indigo',
  'violet',
  'purple',
  'fuchsia',
  'pink',
  'rose',
  'slate',
  'gray',
  'zinc',
  'neutral',
  'stone',
];

export const RULES = [
  {
    name: 'hardcoded-color',
    test: (line) =>
      [
        // e.g. text-red-500, bg-blue-200/20, border-green-400, ring-gray-300
        new RegExp(
          `\\b(?:text|bg|border|ring|fill|stroke|from|to|via|shadow|outline|divide|placeholder)-(${HARDCODED_COLORS.join('|')})-\\d+`,
          'g',
        ),
      ]
        .flatMap((re) => [...line.matchAll(re)].map((m) => m[0]))
        .map((value) => ({
          detail: `hardcoded color "${value}" (use design token: text-danger, bg-warning/10, text-muted, etc.)`,
        })),
  },
  {
    name: 'arbitrary-spacing',
    test: (line) => {
      const re =
        /\b(?:text|gap|gap-x|gap-y|p|px|py|pt|pb|pl|pr|m|mx|my|mt|mb|ml|mr|w|h|min-w|min-h|max-w|max-h|space-x|space-y|top|right|bottom|left|inset)(?:-[xy])?-\[[\d.]+(?:px|rem|em)\]/g;
      return [...line.matchAll(re)].map((m) => ({
        detail: `arbitrary spacing value "${m[0]}" (use design token spacing: gap-2, p-4, etc.)`,
      }));
    },
  },
  {
    name: 'arbitrary-typography',
    test: (line) => {
      const arbitrary = /\b(?:text|leading|tracking)-\[[^\]]+\]/g;
      const offScale = /\btext-(?:5xl|6xl|7xl|8xl|9xl)\b/g;
      return [...[...line.matchAll(arbitrary)].map((m) => m[0]), ...[...line.matchAll(offScale)].map((m) => m[0])].map(
        (value) => ({
          detail: `typography outside design scale "${value}" (use text-xs..text-4xl tokens)`,
        }),
      );
    },
  },
  {
    name: 'arbitrary-radius',
    test: (line) => {
      const re = /\brounded(?:-[trblxy])?-\[[^\]]+\]/g;
      return [...line.matchAll(re)].map((m) => ({
        detail: `arbitrary border-radius "${m[0]}" (use rounded-sm/md/lg/xl/full/card tokens)`,
      }));
    },
  },
  {
    name: 'arbitrary-shadow',
    test: (line) => {
      const re = /\bshadow-\[[^\]]+\]/g;
      return [...line.matchAll(re)].map((m) => ({
        detail: `arbitrary shadow "${m[0]}" (use shadow-sm/md/lg/xl tokens)`,
      }));
    },
  },
  {
    name: 'arbitrary-transition',
    test: (line) => {
      const all = /\btransition-all\b/g;
      const arbitrary = /\b(?:duration|delay|ease)-\[[^\]]+\]/g;
      return [...[...line.matchAll(all)].map((m) => m[0]), ...[...line.matchAll(arbitrary)].map((m) => m[0])].map(
        (value) => ({
          detail: `inconsistent transition "${value}" (use transition-colors/transform/opacity tokens)`,
        }),
      );
    },
  },
  {
    name: 'hardcoded-hex-color',
    test: (line) =>
      line.trim().startsWith('//') || line.includes('var(--')
        ? []
        : [...line.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => ({
            detail: `hardcoded hex color "${m[0]}" (use CSS variable: var(--color-primary), etc.)`,
          })),
  },
  {
    name: 'hardcoded-rgb-color',
    test: (line) => {
      if (line.trim().startsWith('//')) return [];
      const re = /\b(?:rgb|rgba|hsl|hsla)\([^)]+\)/g;
      return [...line.matchAll(re)].map((m) => ({
        detail: `hardcoded color "${m[0]}" (use CSS variable or design token)`,
      }));
    },
  },
  {
    name: 'raw-button',
    excluded: (filePath) => /(?:^|\/)components\/ui\//.test(filePath),
    test: (line) => {
      const re = /<button\b/g;
      return [...line.matchAll(re)].map(() => ({
        detail: 'raw <button> outside components/ui (use shared Button primitive)',
      }));
    },
  },
  {
    name: 'raw-card',
    excluded: (filePath) => /(?:^|\/)components\/ui\//.test(filePath),
    test: (line) => {
      const re = /\brounded-card border border-border\b/g;
      return [...line.matchAll(re)].map(() => ({
        detail: 'raw card styling outside components/ui (use shared Card primitive)',
      }));
    },
  },
];

const SCRIPT_DIR = fileURLToPath(new URL('.', import.meta.url));
const ALLOWLIST_PATH = join(SCRIPT_DIR, 'design-system-allowlist.json');

function loadAllowlist() {
  try {
    return JSON.parse(readFileSync(ALLOWLIST_PATH, 'utf8'));
  } catch {
    return {};
  }
}

export function collectFiles(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (!['node_modules', '.next', 'dist', 'coverage'].includes(entry)) {
        collectFiles(fullPath, files);
      }
    } else if (
      /\.(?:tsx?|jsx?)$/.test(entry) &&
      !/\.(?:test|spec)\.(?:tsx?|jsx?)$/.test(entry)
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

export function collectViolations(targetDir, rootDir = process.cwd(), options = {}) {
  const allowlist = options.allowlist ?? loadAllowlist();
  const selectedRules = options.rules ?? RULES;
  const violations = [];

  for (const filePath of collectFiles(targetDir)) {
    const relativePath = relative(rootDir, resolve(filePath));
    const lines = readFileSync(filePath, 'utf8').split(/\r?\n/);

    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      const allowKey = `${relativePath}:${lineNumber}`;
      for (const rule of selectedRules) {
        if (rule.excluded?.(relativePath)) continue;
        if ((allowlist[rule.name] ?? []).includes(allowKey)) continue;
        for (const hit of rule.test(line)) {
          violations.push({
            file: relativePath,
            line: lineNumber,
            rule: rule.name,
            detail: hit.detail,
          });
        }
      }
    });
  }

  return violations;
}

export function buildStories(violations) {
  const byFile = new Map();
  for (const violation of violations) {
    if (!byFile.has(violation.file)) byFile.set(violation.file, []);
    byFile.get(violation.file).push(violation);
  }
  return [...byFile.entries()].map(([file, items]) => ({
    component: file,
    priority: 'P3',
    title: `Fix design system violations in ${basename(file)}`,
    description: [
      `Component/file \`${file}\` deviates from the admin design system.`,
      '',
      'Violations:',
      ...items.map((item) => `- ${item.file}:${item.line} — ${item.detail}`),
      '',
      'Use design tokens (colors, spacing, typography, radius, shadows, transitions) and shared primitives from components/ui. Ensure responsive-lint and accessibility-lint stay at 0 violations and existing tests pass.',
    ].join('\n'),
    violations: items,
  }));
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const options = { mode: 'lint', target: 'apps/admin/src', json: false };
  for (const arg of args) {
    if (arg === '--selfcheck') options.mode = 'selfcheck';
    else if (arg === '--json') options.json = true;
    else if (arg === '--stories') options.mode = 'stories';
    else options.target = arg;
  }
  return options;
}

function runSelfcheck() {
  const fixtureDir = join(process.cwd(), 'tests/design-system/fixtures');
  const violations = collectViolations(fixtureDir, process.cwd(), { allowlist: {} });
  const hitRules = new Set(violations.map((v) => v.rule));
  const missing = RULES.map((r) => r.name).filter((name) => !hitRules.has(name));
  for (const rule of RULES) {
    console.log(`${rule.name}: ${hitRules.has(rule.name) ? 'OK' : 'MISSING'}`);
  }
  if (missing.length > 0) {
    console.error(`Design system lint self-check failed; missing: ${missing.join(', ')}`);
    process.exit(1);
  }
  process.exit(0);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = parseArgs(process.argv);
  if (options.mode === 'selfcheck') runSelfcheck();

  const violations = collectViolations(options.target);

  if (options.mode === 'stories') {
    console.log(JSON.stringify(buildStories(violations), null, 2));
    process.exit(0);
  }

  if (options.json) {
    console.log(JSON.stringify(violations, null, 2));
  } else {
    for (const violation of violations) {
      console.log(`${violation.file}:${violation.line}  ${violation.detail}`);
    }
    console.log(`Design system lint: ${violations.length} violation(s)`);
  }
  process.exit(violations.length > 0 ? 1 : 0);
}
