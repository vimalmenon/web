import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  extractReuseSection,
  isNewUiComponent,
  isUiChange,
  SHARED_UI_COMPONENTS,
  validateReuseDecision,
} from "./ui-reuse-check.mjs";

const page = "apps/admin/src/pages/Overview.tsx";
const component = "apps/admin/src/components/dashboard/Timeline.tsx";
const barrel = "apps/admin/src/components/ui/index.tsx";
const testFile = "apps/admin/src/components/Timeline.test.tsx";
const specFile = "apps/admin/src/components/Timeline.spec.tsx";
const reused = "- Reused: `Card`, `Badge`, `Button`";
const fresh =
  "- Reused: none\n- New component: `Timeline` — interactive event history";
const reason =
  "Card can group events but cannot coordinate keyboard focus across a timeline.";
const section = (fields) => `## UI component reuse\n${fields}`;
const validate = (fields, addedFiles = []) =>
  validateReuseDecision({
    body: section(fields),
    changedFiles: [page, ...addedFiles],
    addedFiles,
  });

test("extracts case-insensitive headings and stops at the next section", () => {
  assert.equal(
    extractReuseSection(
      `## Summary\r\n### UI COMPONENT REUSE\r\n${reused}\r\n## Tests\r\nBadge`,
    ),
    reused,
  );
  assert.equal(
    extractReuseSection(`#### UI component reuse\n${reused}`),
    reused,
  );
  assert.equal(extractReuseSection("# UI component reuse\nCard"), null);
});

test("admin TSX paths are governed, excluding tests and specs", () => {
  for (const file of [page, component, barrel, "apps/admin/src/App.tsx"]) {
    assert.ok(isUiChange(file), file);
  }
  for (const file of [
    testFile,
    specFile,
    "apps/admin/src/lib/api.ts",
    "apps/other/src/App.tsx",
  ]) {
    assert.ok(!isUiChange(file), file);
  }
});

test("added admin components are governed outside the shared UI directory", () => {
  assert.ok(isNewUiComponent(component));
  assert.ok(isNewUiComponent("apps/admin/src/components/Timeline.tsx"));
  for (const file of [page, barrel, testFile, specFile]) {
    assert.ok(!isNewUiComponent(file), file);
  }
});

test("skips docs, config, and test-only PRs", () => {
  assert.deepEqual(
    validateReuseDecision({
      changedFiles: [
        "apps/admin/README.md",
        ".github/workflows/ci.yml",
        testFile,
      ],
    }),
    {
      ok: true,
      skipped: true,
      errors: [],
      uiFiles: [],
      newComponents: [],
      mentioned: [],
      section: null,
    },
  );
});

test("requires a reuse section and a Reused line", () => {
  const missing = validateReuseDecision({
    changedFiles: [page],
    body: "## Summary\nCard",
  });
  assert.equal(missing.ok, false);
  assert.match(
    missing.errors.join("\n"),
    /## UI component reuse.*ui-component-reuse-checklist\.md/,
  );
  assert.match(validate("Card").errors.join("\n"), /Add a Reused: line/);
});

test("accepts named shared components, including the documented alias", () => {
  const result = validateReuseDecision({
    changedFiles: [page],
    body: `### ui COMPONENT reuse\n${reused}`,
  });
  assert.ok(result.ok);
  assert.deepEqual(result.mentioned, ["Badge", "Button", "Card"]);
  assert.ok(
    validate(`${reused}\n- New components: none\n- Reuse rationale: N/A`).ok,
  );
  assert.ok(validate(`- Reused: ${SHARED_UI_COMPONENTS.join(", ")}`).ok);
  assert.deepEqual(validate("- Reused: SuggestionTextarea").mentioned, [
    "SuggestionTextarea",
  ]);
});

test("rejects none, unknown names, and names found only in comments or other sections", () => {
  for (const fields of [
    "- Reused: none",
    "- Reused: CustomCard",
    "- Reused: ...\n<!-- Card -->\n## Tests\nCard",
  ]) {
    const result = validate(fields);
    assert.equal(result.ok, false);
    assert.match(result.errors.join("\n"), /Name the shared ui\/\* component/);
  }
});

test("accepts a substantive rationale for a declared or added component", () => {
  assert.ok(validate(`${fresh}\n- Reuse rationale: ${reason}`).ok);
  const result = validate(
    `${fresh}\n- **Reuse rationale:** \`Card\` can group events,\n  but cannot coordinate keyboard focus across a timeline.\n- [x] Checked the shared barrel`,
    [component],
  );
  assert.ok(result.ok, result.errors.join("\n"));
  assert.deepEqual(result.newComponents, [component]);
  assert.deepEqual(result.mentioned, ["Card"]);
  assert.match(
    result.rationale,
    /^Card can group events,\s+but cannot coordinate keyboard focus across a timeline\.$/,
  );
});

test("rejects missing, short, or unnamed rationale, without counting later checklist items", () => {
  for (const fields of [
    fresh,
    `${fresh}\nReuse rationale: Card is too short`,
    `${fresh}\nReuse rationale: This needs a completely different keyboard interaction.`,
    `${fresh}\nReuse rationale: none\n- [x] Card is named in a later checklist item`,
    `${reused}\n- New component: Timeline\n- Reuse rationale: N/A`,
  ]) {
    const result = validate(fields);
    assert.equal(result.ok, false);
    assert.match(result.errors.join("\n"), /Reuse rationale:/);
  }
});

test("added components need a declaration even when rationale and reuse are present", () => {
  for (const declaration of [
    "",
    "- New components: none",
    "- **New components:** `none`",
    "- New component:",
  ]) {
    const result = validate(
      `${reused}\n${declaration}\n- Reuse rationale: ${reason}`,
      [component],
    );
    assert.equal(result.ok, false);
    assert.match(
      result.errors.join("\n"),
      /Name and justify added components.*Timeline\.tsx/,
    );
  }
  assert.ok(validate(`${reused}\n- New components: none`, [barrel]).ok);
});

test("CLI checks file inputs, reports failures and skips, and runs its self-check", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "ui-reuse-check-"));
  const bodyFile = join(directory, "body.md");
  const changedFile = join(directory, "changed.txt");
  const addedFile = join(directory, "added.txt");
  t.after(() => {
    for (const file of [bodyFile, changedFile, addedFile]) unlinkSync(file);
    rmdirSync(directory);
  });
  writeFileSync(bodyFile, section(`${reused}\n- New components: none`));
  writeFileSync(changedFile, `\n ${page} \r\n ${component} \r\n`);
  writeFileSync(addedFile, `${component}\n`);
  const script = fileURLToPath(
    new URL("./ui-reuse-check.mjs", import.meta.url),
  );
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  const body = ["--body-file", bodyFile];
  const changed = ["--changed-files-file", changedFile];

  const pass = run(...body, ...changed);
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /UI reuse check: OK \(2 admin UI/);

  const fail = run(...body, ...changed, "--added-files-file", addedFile);
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /UI reuse check: 2 violation\(s\)/);
  assert.match(fail.stderr, /Name and justify added components/);

  const skip = run(
    ...body,
    "--changed-files-file",
    join(directory, "missing.txt"),
  );
  assert.equal(skip.status, 0, skip.stderr);
  assert.match(skip.stdout, /UI reuse check: skipped/);

  const usage = run();
  assert.equal(usage.status, 1);
  assert.match(usage.stderr, /Usage:/);

  const badInput = run("--body-file", join(directory, "missing.md"));
  assert.equal(badInput.status, 1);
  assert.match(badInput.stderr, /UI reuse check: ENOENT/);

  const selfcheck = run("--selfcheck");
  assert.equal(selfcheck.status, 0, selfcheck.stderr);
  assert.equal(selfcheck.stdout.match(/: OK$/gm)?.length, 7);
});
