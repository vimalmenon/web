import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  formatFindings,
  parseNavTargets,
  parseRouteSource,
  runCheck,
  validateNavGroupCoherence,
} from "./nav-group-lint.mjs";

test("parses and normalizes literal route and nav paths", () => {
  assert.deepEqual(
    parseRouteSource(`
      <Router path="/not-a-route" />
      <Route
        path = ' stories/:id/ ' />
      <Route path="/stories/:id" />
      <Route path='///' />
      <Route path=" * " />
      <Route path={path} />
    `),
    ["/", "/stories/:id"],
  );
  assert.deepEqual(
    parseNavTargets(`
      { to : '/stories/backlog/?tab=all#top' }
      <Link to = "/stories/backlog#top" />
      <Link to="/" />
      <Link to={destination} />
      <Link to="relative" />
      item.to === "/comparison"
    `),
    ["/", "/stories/backlog"],
  );
});

test("accepts exact links, dynamic bases, and links to dynamic descendants", () => {
  const liveRoutes = [
    "/",
    "/messages",
    "/messages/:id",
    "/stories/:id",
    "/reports.json/:id/items/:item",
  ];
  const manifest = {
    routes: liveRoutes.map((route) => ({ path: route, navGroup: "Overview" })),
  };
  const navTargets = new Set([
    "/",
    "/messages",
    "/stories/COM-906",
    "/reports.json/1/items/2",
  ]);
  assert.deepEqual(
    validateNavGroupCoherence({ liveRoutes, manifest, navTargets }),
    [],
  );

  navTargets
    .add("/reportsXjson/1/items/2")
    .add("/reports.json/1/items/2/extra");
  assert.deepEqual(
    formatFindings(
      validateNavGroupCoherence({ liveRoutes, manifest, navTargets }),
    ),
    [
      "/reports.json/1/items/2/extra: nav entry points to non-existent route",
      "/reportsXjson/1/items/2: nav entry points to non-existent route",
    ].join("\n"),
  );
});

test("reports distinct findings in path and reason order", () => {
  const findings = validateNavGroupCoherence({
    liveRoutes: ["/unregistered", "/orphan", "/orphan", "/duplicate"],
    manifest: {
      routes: [
        { path: "/orphan", navGroup: "Overview" },
        { path: "/duplicate", navGroup: "Overview" },
        { path: "/duplicate", navGroup: "Workspace" },
        { path: "/duplicate", navGroup: " " },
        { path: "/duplicate" },
      ],
    },
    navTargets: ["/broken", "/duplicate", "/broken", "/unregistered"],
  });
  assert.deepEqual(findings, [
    { path: "/broken", reason: "nav entry points to non-existent route" },
    { path: "/duplicate", reason: "duplicate nav group registration" },
    { path: "/duplicate", reason: "missing nav group" },
    { path: "/duplicate", reason: "registered under multiple nav groups" },
    { path: "/orphan", reason: "orphan route not reachable from nav" },
    { path: "/unregistered", reason: "missing nav group registration" },
  ]);
});

test("runCheck reads configured sources and rejects invalid or missing files", (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "nav-group-lint-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const appPath = path.join(dir, "App.tsx");
  const inventoryPath = path.join(dir, "inventory.json");
  const navSources = [path.join(dir, "nav.ts"), path.join(dir, "shell.tsx")];
  writeFileSync(appPath, `<Route path="/" /><Route path="/analytics" />`);
  writeFileSync(
    inventoryPath,
    JSON.stringify({
      routes: ["/", "/analytics"].map((route) => ({
        path: route,
        navGroup: "Overview",
      })),
    }),
  );
  writeFileSync(navSources[0], `{ to: "/" }`);
  writeFileSync(
    navSources[1],
    `<Link to="/" /><Link to="/analytics/?tab=all" />`,
  );

  const options = { appPath, inventoryPath, navSources };
  assert.deepEqual(runCheck(options), {
    findings: [],
    liveRoutes: ["/", "/analytics"],
    navTargets: ["/", "/analytics"],
  });
  assert.throws(
    () => runCheck({ ...options, navSources: [path.join(dir, "missing.ts")] }),
    /ENOENT.*missing\.ts/,
  );
  writeFileSync(inventoryPath, "{");
  assert.throws(() => runCheck(options), /invalid manifest JSON/);
});

test("CLI self-check succeeds", () => {
  const script = fileURLToPath(
    new URL("./nav-group-lint.mjs", import.meta.url),
  );
  const result = spawnSync(process.execPath, [script, "--selfcheck"], {
    encoding: "utf8",
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "Nav group lint self-check: OK");
});

test("importing the helpers does not run the CLI", () => {
  const script = new URL("./nav-group-lint.mjs", import.meta.url).href;
  const result = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", `import ${JSON.stringify(script)}`],
    { encoding: "utf8" },
  );
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "");
});
