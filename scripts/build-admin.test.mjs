import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT_PACKAGE_JSON = fileURLToPath(
  new URL("../package.json", import.meta.url),
);
const ADMIN_PACKAGE_JSON = fileURLToPath(
  new URL("../apps/admin/package.json", import.meta.url),
);
const RESPONSIVE_CONFIG = fileURLToPath(
  new URL("../playwright.responsive.config.ts", import.meta.url),
);

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

test("root package.json exposes a build:admin script that delegates to @repo/admin", () => {
  const root = readJson(ROOT_PACKAGE_JSON);
  const buildAdmin = root.scripts?.["build:admin"];
  assert.ok(
    typeof buildAdmin === "string" && buildAdmin.length > 0,
    "root package.json must define a build:admin script",
  );
  assert.ok(
    buildAdmin.includes("-w @repo/admin") ||
      buildAdmin.includes("--workspace @repo/admin"),
    `build:admin must delegate to the @repo/admin workspace, got: ${buildAdmin}`,
  );
  assert.ok(
    buildAdmin.includes("npm run build"),
    `build:admin must invoke 'npm run build' on the workspace, got: ${buildAdmin}`,
  );
});

test("root build:admin target matches the workspace name referenced by playwright.responsive.config.ts", () => {
  const admin = readJson(ADMIN_PACKAGE_JSON);
  const responsiveConfig = readFileSync(RESPONSIVE_CONFIG, "utf8");

  assert.equal(
    admin.name,
    "@repo/admin",
    "apps/admin/package.json must declare name '@repo/admin'",
  );
  assert.ok(
    responsiveConfig.includes("@repo/admin"),
    "playwright.responsive.config.ts must reference the @repo/admin workspace",
  );
});

test("apps/admin workspace declares a build script that the root build:admin delegates to", () => {
  const admin = readJson(ADMIN_PACKAGE_JSON);
  assert.ok(
    typeof admin.scripts?.build === "string" && admin.scripts.build.length > 0,
    "apps/admin/package.json must define a build script",
  );
});
