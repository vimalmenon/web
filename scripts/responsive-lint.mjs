import fs from "node:fs";
import path from "node:path";

// Flags arbitrary fixed pixel widths (w-[Npx], min-w-[Npx]); excludes max-w-*, min-w-0, and breakpoint-prefixed widths.
const FIXED_WIDTH_RE = /(?:^|[^-])(?:w|min-w)-\[[0-9]/;

// Flags a multi-column grid count with no responsive prefix (grid-cols-3 but not sm:grid-cols-3).
const BARE_GRID_COLS_RE = /(?<![\w:])grid-cols-[2-9]/;

// Flags pre-wrapped whitespace without word-breaking support on the same line.
const WHITESPACE_PRE_WRAP_RE = /whitespace-pre-wrap/;

// Best-effort only: this cannot measure layout; the Playwright scrollWidth gate is authoritative.
const BARE_FIT_RE = /(?<![\w:-])(?:min-)?w-fit\b/;
// Best-effort only: this cannot measure layout; the Playwright scrollWidth gate is authoritative.
const OVERFLOW_X_HIDDEN_RE = /overflow-x-hidden/;
// Best-effort only: this cannot measure layout; the Playwright scrollWidth gate is authoritative.
const BARE_WHITESPACE_NOWRAP_RE = /(?<![\w:-])whitespace-nowrap/;
// Best-effort only: this cannot measure layout; the Playwright scrollWidth gate is authoritative.
const BARE_FLEX_NOWRAP_RE = /(?<![\w:-])flex-nowrap/;
// Best-effort only: this cannot measure layout; the Playwright scrollWidth gate is authoritative.
const TRUNCATE_RE = /\btruncate\b/;

// Empty: all known violations are fixed at source; keep this empty.
const ALLOWLIST = new Set([]);

const selfcheck = process.argv[2] === "--selfcheck";
const targetDirectory = selfcheck
  ? "tests/responsive/fixtures/overflow-fixtures.tsx"
  : (process.argv[2] ?? "apps/admin/src");
const violations = [];
const ruleHits = new Set();

function collectFiles(directory) {
  const files = [];

  if (directory.endsWith(".tsx") || directory.endsWith(".ts")) {
    if (
      fs.existsSync(directory) &&
      !/\.(?:test|spec)\.(?:tsx|ts)$/.test(path.basename(directory))
    ) {
      return [directory];
    }

    return files;
  }

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === "dist"
    ) {
      continue;
    }

    const filePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(filePath));
    } else if (
      entry.isFile() &&
      /\.(?:tsx|ts)$/.test(entry.name) &&
      !/\.(?:test|spec)\.(?:tsx|ts)$/.test(entry.name)
    ) {
      files.push(filePath);
    }
  }

  return files;
}

if (selfcheck && !fs.existsSync(targetDirectory)) {
  console.error(
    `Responsive lint self-check fixture not found: ${targetDirectory}`,
  );
  process.exit(1);
}

for (const filePath of collectFiles(targetDirectory)) {
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  lines.forEach((line, index) => {
    const location = `${filePath}:${index + 1}`;

    if (FIXED_WIDTH_RE.test(line)) {
      ruleHits.add("arbitrary fixed pixel width");
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(`${location}  arbitrary fixed pixel width`);
      }
    }

    if (BARE_GRID_COLS_RE.test(line)) {
      ruleHits.add("bare grid column count without responsive prefix");
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  bare grid column count without responsive prefix`,
        );
      }
    }

    if (
      WHITESPACE_PRE_WRAP_RE.test(line) &&
      !/break-words|break-all/.test(line)
    ) {
      ruleHits.add("whitespace-pre-wrap without break-words or break-all");
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  whitespace-pre-wrap without break-words or break-all`,
        );
      }
    }

    if (BARE_FIT_RE.test(line)) {
      ruleHits.add(
        "w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto)",
      );
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto)`,
        );
      }
    }

    if (OVERFLOW_X_HIDDEN_RE.test(line)) {
      ruleHits.add(
        "overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide)",
      );
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide)`,
        );
      }
    }

    if (BARE_WHITESPACE_NOWRAP_RE.test(line)) {
      ruleHits.add(
        "bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped)",
      );
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped)`,
        );
      }
    }

    if (BARE_FLEX_NOWRAP_RE.test(line) && !/overflow-x-auto/.test(line)) {
      ruleHits.add("bare flex-nowrap without overflow-x-auto");
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  bare flex-nowrap without overflow-x-auto`,
        );
      }
    }

    if (TRUNCATE_RE.test(line) && !/min-w-0|max-w-/.test(line)) {
      ruleHits.add(
        "truncate without min-w-0 or max-w-* constraint (flex child needs min-w-0 to shrink)",
      );
      if (selfcheck || !ALLOWLIST.has(location)) {
        violations.push(
          `${location}  truncate without min-w-0 or max-w-* constraint (flex child needs min-w-0 to shrink)`,
        );
      }
    }
  });
}

if (selfcheck) {
  const rules = [
    "arbitrary fixed pixel width",
    "bare grid column count without responsive prefix",
    "whitespace-pre-wrap without break-words or break-all",
    "w-fit/min-w-fit without responsive prefix (nav/tab container must be w-full max-w-full overflow-x-auto)",
    "overflow-x-hidden (masks horizontal overflow; use overflow-x-auto on the scroll container, never hide)",
    "bare whitespace-nowrap (should be sm:whitespace-nowrap or wrapped)",
    "bare flex-nowrap without overflow-x-auto",
    "truncate without min-w-0 or max-w-* constraint (flex child needs min-w-0 to shrink)",
  ];
  const missingRules = rules.filter((rule) => !ruleHits.has(rule));

  for (const rule of rules) {
    console.log(`${rule}: ${ruleHits.has(rule) ? "OK" : "MISSING"}`);
  }

  if (missingRules.length > 0) {
    console.error(
      `Responsive lint self-check failed; missing: ${missingRules.join(", ")}`,
    );
    process.exit(1);
  }

  process.exit(0);
}

for (const violation of violations) {
  console.log(violation);
}

console.log(`Responsive lint: ${violations.length} violation(s)`);
process.exit(violations.length > 0 ? 1 : 0);

// TODO(responsive-audit, COM-2154): Final responsive-lint audit after the TODO
// audit edits (COM-2144, COM-2145). `node scripts/responsive-lint.mjs` exits 0
// with 0 violation(s) across apps/admin/src, and `--selfcheck` passes all 8
// rules. Remaining gaps recorded for follow-up:
// - Touch-target findings in apps/admin/src/components/ui/index.tsx (COM-2144):
//   Button sm:min-h-0 override/py padding, ClearableInput clear button ~22px,
//   Select py-1.5 with no min-h-11. Responsive-lint does not check touch targets.
// - Components lacking a dedicated *.test.tsx (flagged): components/
//   AccessDeniedPage.tsx, ConnectionBanner.tsx, ContentPipelinePage.tsx,
//   InstallPromptBanner.tsx, PhaseStepper.tsx, SignInPage.tsx, StatCard.tsx,
//   UpdatePromptBanner.tsx, ui/DataTable.tsx, ui/Textarea.tsx, ui/index.tsx;
//   pages/AnomaliesPage.tsx, BlogWriterPage.tsx, QAPage.tsx,
//   ReleaseNotesPage.tsx, ScriptWriterPage.tsx.
