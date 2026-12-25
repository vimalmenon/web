import fs from "node:fs";
import path from "node:path";

// Image elements must provide an alt attribute on the same line.
const IMAGE_MISSING_ALT_RE = /<img\b(?!.*\balt\s*=)/i;

// Clickable non-interactive elements must provide keyboard support.
const CLICKABLE_NON_INTERACTIVE_RE =
  /<(?:div|span|li|tr|td|article|section|p)\b(?=.*\b(?:onClick|onMouseDown)\b)(?!.*\b(?:role|tabIndex|onKeyDown|onKeyUp)\s*=)/i;

// tabindex > 0 (keyboard navigation trap indicator).
const TABINDEX_POSITIVE_RE = /tabindex\s*=\s*["']?([1-9]\d*)["']?/i;

// outline-none or outline-hidden on focusable elements (missing focus indicator).
const OUTLINE_NONE_RE =
  /(?:outline-none|outline-hidden|focus:outline-none|focus-visible:outline-none)/;

// A focus indicator paired with outline-none (ring/outline/border/shadow/bg/underline) is valid.
const FOCUS_INDICATOR_RE =
  /(?:focus-visible|focus):(?:ring-|outline-(?!none\b|hidden\b)|border-|shadow-|bg-|underline)/;

// aria-hidden="true" on focusable elements.
const ARIA_HIDDEN_FOCUSABLE_RE =
  /<(?:button|a\b[^>]*\bhref\b|input|select|textarea|summary)\b(?=[^>]*\baria-hidden\s*=\s*["']?true["']?)/;

// Form inputs without associated labels.
const INPUT_NO_LABEL_RE =
  /<input\b(?=[^>]*\btype\s*=\s*["']?(?:text|email|password|tel|url|number|search|date|time|datetime-local|month|week|color|file)["']?)(?!.*\b(?:aria-label|aria-labelledby|id|placeholder)\s*=)/;

const targetDirectory = process.argv[2] ?? "apps/admin/src";
const violations = [];

function collectFiles(directory) {
  const files = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (
      ["node_modules", ".next", "dist", "test", "compliance-tests"].includes(
        entry.name,
      )
    )
      continue;

    const filePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(filePath));
    } else if (
      entry.isFile() &&
      /\.(?:ts|tsx)$/.test(entry.name) &&
      !/\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name)
    ) {
      files.push(filePath);
    }
  }

  return files;
}

function hasAccessibleTextAttributes(attributes) {
  return /\b(?:aria-label|aria-labelledby|title)\s*=/.test(attributes);
}

function stripTagsAndComments(contents) {
  return contents
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, "")
    .trim();
}

for (const filePath of collectFiles(targetDirectory)) {
  const source = fs.readFileSync(filePath, "utf8");
  const lines = source.split(/\r?\n/);

  lines.forEach((line, index) => {
    const location = `${filePath}:${index + 1}`;

    if (IMAGE_MISSING_ALT_RE.test(line)) {
      violations.push(`${location}  image missing alt attribute`);
    }

    if (CLICKABLE_NON_INTERACTIVE_RE.test(line)) {
      violations.push(
        `${location}  clickable non-interactive element without keyboard support`,
      );
    }

    const tabindexMatch = line.match(TABINDEX_POSITIVE_RE);
    if (tabindexMatch) {
      violations.push(
        `${location}  tabindex > 0 (keyboard navigation trap): tabindex="${tabindexMatch[1]}"`,
      );
    }

    if (OUTLINE_NONE_RE.test(line) && !FOCUS_INDICATOR_RE.test(line)) {
      violations.push(
        `${location}  missing focus indicator (outline-none/outline-hidden)`,
      );
    }

    if (ARIA_HIDDEN_FOCUSABLE_RE.test(line)) {
      violations.push(`${location}  aria-hidden="true" on focusable element`);
    }

    if (INPUT_NO_LABEL_RE.test(line)) {
      violations.push(`${location}  form input without associated label`);
    }
  });

  const lineOf = (offset) => source.slice(0, offset).split(/\r?\n/).length;

  // Buttons without accessible text (empty children and no aria-label/labelledby/title).
  for (const match of source.matchAll(
    /<button\b([^>]*)>([\s\S]*?)<\/button>/g,
  )) {
    const [full, attributes, contents] = match;
    if (
      !hasAccessibleTextAttributes(attributes) &&
      stripTagsAndComments(contents) === ""
    ) {
      violations.push(
        `${filePath}:${lineOf(match.index)}  button without accessible text`,
      );
    }
    void full;
  }

  // Links without accessible text (empty children and no aria-label/labelledby/title).
  for (const match of source.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const [full, attributes, contents] = match;
    if (
      /\bhref\s*=/.test(attributes) &&
      !hasAccessibleTextAttributes(attributes) &&
      stripTagsAndComments(contents) === ""
    ) {
      violations.push(
        `${filePath}:${lineOf(match.index)}  link without accessible text`,
      );
    }
    void full;
  }
}

for (const violation of violations) console.log(violation);
console.log(`Accessibility lint: ${violations.length} violation(s)`);
process.exit(violations.length > 0 ? 1 : 0);
