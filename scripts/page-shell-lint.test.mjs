import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintPage } from "./page-shell-lint.mjs";

const fixture = "tests/page-shell/fixtures/missing-page-shell.tsx";
const page = "apps/admin/src/pages/nested/NewPage.tsx";
const legacyPage = "apps/admin/src/pages/About.tsx";

test("self-check succeeds and the fixture reports the direct header location", () => {
  const result = spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL("./page-shell-lint.mjs", import.meta.url)),
      "--selfcheck",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^Page shell lint self-check: OK$/m);

  const source = readFileSync(
    new URL(`../${fixture}`, import.meta.url),
    "utf8",
  );
  assert.deepEqual(lintPage(source, fixture), [
    `${fixture}:5  Use AdminPageShell instead of <PageHeader>`,
  ]);
  assert.deepEqual(lintPage(source, legacyPage), []);
  assert.equal(
    lintPage(source, legacyPage, { ignoreAllowlist: true }).length,
    1,
  );
});

test("accepts both shell names and ignores JSX-like strings", () => {
  for (const shell of ["AdminPageShell", "PageShell"]) {
    assert.deepEqual(
      lintPage(
        `const fake = "<PageHeader />";\nconst page = <${shell}
          actions={<Button />}
          relatedLinks={[]}
        />;`,
        page,
      ),
      [],
    );
  }
  assert.deepEqual(
    lintPage('const fake = "<PageShell relatedLinks={[]} />";', page),
    [`${page}:1  Render AdminPageShell or PageShell with relatedLinks=`],
  );
});

test("requires a valued relatedLinks prop on the shell itself, even on a legacy page", () => {
  for (const props of [
    "",
    "relatedLinks",
    "actions={<Other relatedLinks={[]} />}",
  ]) {
    assert.deepEqual(
      lintPage(`const page = <PageShell ${props} />;`, legacyPage),
      [`${legacyPage}:1  <PageShell> requires relatedLinks=`],
    );
  }
});

test("rejects direct header and related links even when a shell is present", () => {
  const source = `const page = <AdminPageShell relatedLinks={[]}>
    <PageHeader />
    <RelatedLinks />
  </AdminPageShell>;`;
  assert.deepEqual(lintPage(source, page), [
    `${page}:2  Use AdminPageShell instead of <PageHeader>`,
    `${page}:3  Use AdminPageShell instead of <RelatedLinks>`,
  ]);
});
