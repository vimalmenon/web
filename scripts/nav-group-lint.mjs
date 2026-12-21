import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  formatFindings,
  parseManifestText,
  REPO_ROOT,
} from "./route-inventory-check.mjs";

export { formatFindings };

export const DEFAULTS = {
  appPath: path.join(REPO_ROOT, "apps/admin/src/App.tsx"),
  inventoryPath: path.join(REPO_ROOT, "apps/admin/route-inventory.json"),
  navSources: [
    "nav.ts",
    "nav/hubs.ts",
    "components/ui/PONav.tsx",
    "components/ui/StoriesNav.tsx",
    "components/AppShell.tsx",
  ].map((file) => path.join(REPO_ROOT, "apps/admin/src", file)),
};

function normalizePath(value) {
  return `/${value.trim().replace(/^\/+|\/+$/g, "")}`;
}

export function parseRouteSource(source) {
  const routes = new Set();
  for (const [, , route] of source.matchAll(
    /<Route\b[^>]*?\bpath\s*=\s*(["'])(.*?)\1/gs,
  )) {
    const trimmed = route.trim();
    if (trimmed && trimmed !== "*") routes.add(normalizePath(trimmed));
  }
  return [...routes].sort();
}

export function parseNavTargets(source) {
  const targets = new Set();
  for (const [, , target] of source.matchAll(
    /\bto\s*[:=]\s*(["'])(\/.*?)\1/g,
  )) {
    targets.add(normalizePath(target.split(/[?#]/)[0]));
  }
  return [...targets].sort();
}

function dynamicRoutePattern(route) {
  const pattern = route
    .split("/")
    .map((segment) =>
      segment.startsWith(":")
        ? "[^/]+"
        : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("/");
  return new RegExp(`^${pattern}$`);
}

export function validateNavGroupCoherence({
  liveRoutes,
  manifest,
  navTargets,
}) {
  const routes = new Set(liveRoutes);
  const targets = new Set(navTargets);
  const findings = [];
  const dynamicPatterns = [];
  for (const route of routes) {
    const entries = manifest.routes.filter((entry) => entry?.path === route);
    if (entries.length === 0) {
      findings.push({ path: route, reason: "missing nav group registration" });
    } else {
      if (entries.length > 1) {
        findings.push({
          path: route,
          reason: "duplicate nav group registration",
        });
      }
      const groups = entries.map(({ navGroup }) =>
        typeof navGroup === "string" ? navGroup.trim() : "",
      );
      if (groups.includes(""))
        findings.push({ path: route, reason: "missing nav group" });
      if (new Set(groups.filter(Boolean)).size > 1) {
        findings.push({
          path: route,
          reason: "registered under multiple nav groups",
        });
      }
    }

    let reachable = targets.has(route);
    const paramIndex = route.indexOf(":");
    if (paramIndex !== -1) {
      dynamicPatterns.push(dynamicRoutePattern(route));
      const base = route.slice(0, paramIndex).replace(/\/+$/, "");
      reachable ||=
        targets.has(base) ||
        [...targets].some((target) => target.startsWith(`${base}/`));
    }
    if (!reachable)
      findings.push({
        path: route,
        reason: "orphan route not reachable from nav",
      });
  }

  for (const target of targets) {
    if (
      !routes.has(target) &&
      !dynamicPatterns.some((pattern) => pattern.test(target))
    ) {
      findings.push({
        path: target,
        reason: "nav entry points to non-existent route",
      });
    }
  }
  return findings.sort(
    (left, right) =>
      left.path.localeCompare(right.path) ||
      left.reason.localeCompare(right.reason),
  );
}

export function runCheck({
  appPath = DEFAULTS.appPath,
  inventoryPath = DEFAULTS.inventoryPath,
  navSources = DEFAULTS.navSources,
} = {}) {
  const liveRoutes = parseRouteSource(fs.readFileSync(appPath, "utf8"));
  const manifest = parseManifestText(fs.readFileSync(inventoryPath, "utf8"));
  const navTargets = [
    ...new Set(
      navSources.flatMap((file) =>
        parseNavTargets(fs.readFileSync(file, "utf8")),
      ),
    ),
  ].sort();
  const findings = validateNavGroupCoherence({
    liveRoutes,
    manifest,
    navTargets,
  });
  return { findings, liveRoutes, navTargets };
}

function selfCheck() {
  const findings = validateNavGroupCoherence({
    liveRoutes: ["/unregistered", "/groupless", "/duplicate", "/orphan"],
    manifest: {
      routes: [
        { path: "/groupless", navGroup: "" },
        { path: "/duplicate", navGroup: "Overview" },
        { path: "/duplicate", navGroup: "Workspace" },
        { path: "/orphan", navGroup: "Overview" },
      ],
    },
    navTargets: ["/unregistered", "/groupless", "/duplicate", "/broken"],
  });
  const reasons = new Set(findings.map(({ reason }) => reason));
  const missing = [
    "missing nav group registration",
    "missing nav group",
    "duplicate nav group registration",
    "registered under multiple nav groups",
    "orphan route not reachable from nav",
    "nav entry points to non-existent route",
  ].filter((reason) => !reasons.has(reason));
  if (missing.length) {
    console.error(`Nav group lint self-check: missing ${missing.join(", ")}`);
    return 1;
  }
  console.log("Nav group lint self-check: OK");
  return 0;
}

function main() {
  if (process.argv.includes("--selfcheck")) return selfCheck();
  try {
    const { findings } = runCheck();
    if (findings.length) console.log(formatFindings(findings));
    console.log(`Nav group lint: ${findings.length} finding(s)`);
    return findings.length ? 1 : 0;
  } catch (error) {
    console.error(`Nav group lint failed: ${error.message}`);
    return 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
