import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const SHARED_UI_COMPONENTS = [
  "StoryRow",
  "PONav",
  "StoriesNav",
  "SuggestionTextarea",
  "Textarea",
  "Breadcrumb",
  "KpiStrip",
  "RelatedLinks",
  "StorySpecs",
  "TabLinks",
  "Tabs",
  "Badge",
  "Button",
  "Card",
  "AdminPageShell",
  "PageHeader",
  "PageShell",
  "ErrorNote",
  "EmptyNote",
  "Skeleton",
  "ClearableInput",
  "DateInput",
  "Select",
  "DatePicker",
  "Calendar",
  "Popover",
];

export function extractReuseSection(body) {
  const heading = /^#{2,4}[ \t]+UI component reuse[ \t]*\r?$/im.exec(body);
  if (!heading) return null;
  return body
    .slice(heading.index + heading[0].length)
    .split(/^#{2,4}[ \t]+/m, 1)[0]
    .trim();
}

export function isUiChange(file) {
  return (
    /^apps\/admin\/src\/.+\.tsx$/.test(file) &&
    !/\.(test|spec)\.tsx$/.test(file) &&
    !/\/main\.tsx$/.test(file)
  );
}

export function isNewUiComponent(file) {
  return (
    isUiChange(file) &&
    file.startsWith("apps/admin/src/components/") &&
    !file.startsWith("apps/admin/src/components/ui/")
  );
}

const docs = "apps/admin/docs/ui-component-reuse-checklist.md";
const mentions = (text) =>
  SHARED_UI_COMPONENTS.filter((name) => new RegExp(`\\b${name}\\b`).test(text));
const plainText = (text) => text.replace(/[`*_~]/g, "").trim();

export function validateReuseDecision({
  body = "",
  changedFiles = [],
  addedFiles = [],
} = {}) {
  const uiFiles = changedFiles.filter(isUiChange);
  const errors = [];
  if (!uiFiles.length) {
    return {
      ok: true,
      skipped: true,
      errors,
      uiFiles,
      newComponents: [],
      mentioned: [],
      section: null,
    };
  }

  const newComponents = addedFiles.filter(isNewUiComponent);
  const section = extractReuseSection(body.replace(/<!--[\s\S]*?-->/g, ""));
  let mentioned = [];
  let rationale = "";
  if (section === null) {
    errors.push(
      `Add a ## UI component reuse section to the PR body. See ${docs}.`,
    );
  } else {
    mentioned = mentions(section);
    const fields = [
      ...section.matchAll(
        /^[ \t]*(?:[-*][ \t]+)?(?:\*\*)?(Reused|New components?|Reuse rationale)(?:\*\*)?[ \t]*:(?:\*\*)?[ \t]*(.*)$/gim,
      ),
    ];
    const reused = fields.find((field) => /^reused$/i.test(field[1]));
    const declaresNew = fields.some((field) => {
      if (!/^new components?$/i.test(field[1])) return false;
      const value = plainText(field[2]);
      return value !== "" && !/^none\b/i.test(value);
    });

    if (!reused)
      errors.push("Add a Reused: line to the UI component reuse section.");
    if (!mentioned.length) {
      errors.push(
        "Name the shared ui/* component(s) reused (e.g. Card, Badge, Button).",
      );
    }

    if (newComponents.length && !declaresNew) {
      errors.push(
        `Name and justify added components on a New component: or New components: line (${newComponents.join(", ")}).`,
      );
    }
    if (newComponents.length || declaresNew) {
      const index = fields.findIndex((field) =>
        /^reuse rationale$/i.test(field[1]),
      );
      if (index >= 0) {
        const [line, , value] = fields[index];
        const continuation = section
          .slice(fields[index].index + line.length, fields[index + 1]?.index)
          .split(/^[ \t]*(?:[-+*]|\d+[.)]|#{1,6})[ \t]+/m, 1)[0];
        rationale = plainText(`${value}${continuation}`);
      }
      if (rationale.length < 30 || !mentions(rationale).length) {
        errors.push(
          "Add a Reuse rationale: naming an existing shared ui/* component you considered and a specific reason it does not fit (at least 30 characters).",
        );
      }
    }
  }
  return {
    ok: errors.length === 0,
    skipped: false,
    errors,
    uiFiles,
    newComponents,
    mentioned,
    section,
    rationale,
  };
}

function selfcheck() {
  const ui = { changedFiles: ["apps/admin/src/pages/Overview.tsx"] };
  const file = "apps/admin/src/components/Timeline.tsx";
  const added = { changedFiles: [file], addedFiles: [file] };
  const section = "## UI component reuse\n";
  const reused = `${section}- Reused: Card, Badge, Button\n`;
  const fresh = `${section}- Reused: none\n- New component: Timeline\n`;
  const cases = [
    ["docs PR skipped", { changedFiles: [docs] }, true, true],
    ["UI PR missing section", ui, false],
    ["UI PR reuses components", { ...ui, body: reused }, true],
    [
      "UI PR names no shared components",
      { ...ui, body: `${section}Reused: none` },
      false,
    ],
    [
      "new component with rationale",
      {
        ...added,
        body: `${fresh}- Reuse rationale: Card groups content but does not support chronological keyboard navigation.`,
      },
      true,
    ],
    ["new component missing rationale", { ...ui, body: fresh }, false],
    [
      "added component declared as none",
      { ...added, body: `${reused}- New components: none` },
      false,
    ],
  ];
  let failed = false;
  for (const [name, input, ok, skipped = false] of cases) {
    const result = validateReuseDecision(input);
    if (result.ok === ok && result.skipped === skipped) {
      console.log(`${name}: OK`);
    } else {
      failed = true;
      console.error(
        `${name}: FAIL ${result.errors.join("; ") || "unexpected pass or skip"}`,
      );
    }
  }
  return failed ? 1 : 0;
}

function readFiles(file) {
  if (!file) return [];
  try {
    return readFileSync(file, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function main() {
  try {
    const { values } = parseArgs({
      options: {
        selfcheck: { type: "boolean" },
        "body-file": { type: "string" },
        "changed-files-file": { type: "string" },
        "added-files-file": { type: "string" },
      },
    });
    if (values.selfcheck) return selfcheck();
    if (!values["body-file"]) {
      console.error(
        "Usage: node scripts/ui-reuse-check.mjs --selfcheck | --body-file <path> [--changed-files-file <path>] [--added-files-file <path>]",
      );
      return 1;
    }
    const result = validateReuseDecision({
      body: readFileSync(values["body-file"], "utf8"),
      changedFiles: readFiles(values["changed-files-file"]),
      addedFiles: readFiles(values["added-files-file"]),
    });
    if (result.skipped) {
      console.log("UI reuse check: skipped (no admin UI .tsx changes)");
    } else if (!result.ok) {
      console.error(`UI reuse check: ${result.errors.length} violation(s)`);
      for (const error of result.errors) console.error(`- ${error}`);
      return 1;
    } else {
      console.log(
        `UI reuse check: OK (${result.uiFiles.length} admin UI .tsx change(s))`,
      );
    }
    return 0;
  } catch (error) {
    console.error(`UI reuse check: ${error.message}`);
    return 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
