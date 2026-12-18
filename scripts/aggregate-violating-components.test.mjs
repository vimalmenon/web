import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  aggregateViolatingComponents,
  readAuditArtifact,
} from "./aggregate-violating-components.mjs";

const foo = "apps/admin/src/components/Foo.tsx";
const bar = "apps/admin/src/components/Bar.tsx";
const clean = "apps/admin/src/components/Clean.tsx";
const violations = [{ rule: "fixed-pixel-width", detail: "Uses 320px" }];
const mixed = [
  { stub: foo, violations },
  { stub: clean, violations: [] },
];

test("aggregates array entries and omits clean components", () => {
  assert.deepEqual(aggregateViolatingComponents(mixed), { [foo]: violations });
});

test("aggregates object-map entries in stub path order and omits clean components", () => {
  const result = aggregateViolatingComponents({
    [foo]: { violations },
    [clean]: { violations: [] },
    [bar]: { violations: ["fixed-pixel-width"] },
  });
  assert.deepEqual(result, { [bar]: ["fixed-pixel-width"], [foo]: violations });
  assert.deepEqual(Object.keys(result), [bar, foo]);
});

test("rejects malformed artifact shapes", () => {
  for (const artifact of [null, "audit"]) {
    assert.throws(
      () => aggregateViolatingComponents(artifact),
      /array or an object map/,
    );
  }
  for (const artifact of [
    [{ violations }],
    [{ stub: 1, violations }],
    { " ": { violations } },
  ]) {
    assert.throws(
      () => aggregateViolatingComponents(artifact),
      /non-empty stub path/,
    );
  }
  for (const artifact of [[{ stub: foo }], { [foo]: { violations: "rule" } }]) {
    assert.throws(
      () => aggregateViolatingComponents(artifact),
      /Foo\.tsx.*violations array/,
    );
  }
  assert.throws(
    () => aggregateViolatingComponents([{ stub: foo, violations: [null] }]),
    /Foo\.tsx.*must be strings or objects/,
  );
});

test("CLI prints JSON and reports unreadable or malformed artifacts", (t) => {
  const directory = mkdtempSync(
    join(tmpdir(), "aggregate-violating-components-"),
  );
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const fixture = join(directory, "mixed.json");
  const missing = join(directory, "missing.json");
  const malformed = join(directory, "malformed.json");
  writeFileSync(fixture, JSON.stringify(mixed));
  writeFileSync(malformed, "{");

  const script = fileURLToPath(
    new URL("./aggregate-violating-components.mjs", import.meta.url),
  );
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      cwd: directory,
      encoding: "utf8",
    });

  const pass = run(fixture);
  assert.equal(pass.status, 0, pass.stderr);
  assert.deepEqual(JSON.parse(pass.stdout), { [foo]: violations });

  const defaultDirectory = join(directory, "apps/admin/docs");
  mkdirSync(defaultDirectory, { recursive: true });
  writeFileSync(
    join(defaultDirectory, "component-audit-results.json"),
    JSON.stringify([{ stub: clean, violations: [] }]),
  );
  const empty = run();
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout), {});

  const notFound = run(missing);
  assert.equal(notFound.status, 1);
  assert.match(
    notFound.stderr,
    /^aggregate-violating-components: Cannot read audit artifact .*missing\.json/,
  );

  assert.throws(
    () => readAuditArtifact(malformed),
    /Invalid JSON.*malformed\.json/,
  );
  const invalid = run(malformed);
  assert.equal(invalid.status, 1);
  assert.match(
    invalid.stderr,
    /^aggregate-violating-components: Invalid JSON .*malformed\.json/,
  );
});
