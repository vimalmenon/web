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
  routesPath: path.join(REPO_ROOT, "apps/admin/src/routes.ts"),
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

function parseRoutesConstants(source) {
  const map = new Map();
  const routesMatch =
    /export\s+const\s+ROUTES\s*=\s*\{([\s\S]*?)\}\s+as\s+const/.exec(source);
  if (!routesMatch) return map;

  const routesBody = routesMatch[1];

  const parseObject = (text, prefix = "") => {
    const nestedPattern = /(\w+)\s*:\s*\{([^}]+)\}/g;
    const nestedRanges = [];
    for (const match of text.matchAll(nestedPattern)) {
      const key = match[1];
      const nestedText = match[2];
      const newPrefix = prefix ? `${prefix}.${key}` : key;
      parseObject(nestedText, newPrefix);
      nestedRanges.push({
        start: match.index,
        end: match.index + match[0].length,
      });
    }

    const simplePattern = /(\w+)\s*:\s*'([^']+)'/g;
    for (const match of text.matchAll(simplePattern)) {
      const isInsideNested = nestedRanges.some(
        (range) => match.index >= range.start && match.index < range.end,
      );
      if (isInsideNested) continue;

      const key = match[1];
      const value = match[2];
      map.set(prefix ? `${prefix}.${key}` : key, value);
    }
  };

  parseObject(routesBody);
  return map;
}

function resolveRouteReference(rawRoute, routesMap) {
  if (rawRoute.startsWith("ROUTES.")) {
    return routesMap.get(rawRoute.slice(7)) || null;
  }
  return rawRoute;
}

export function parseRouteSource(source, routesSource) {
  const routes = new Set();
  const routesMap = parseRoutesConstants(routesSource);

  for (const match of source.matchAll(
    /<Route\b[^>]*?\bpath\s*=\s*(?:"([^"]+)"|{([^}]+)})/gs,
  )) {
    const rawRoute = (match[1] || match[2] || "").trim();
    if (!rawRoute || rawRoute === "*") continue;

    const route = resolveRouteReference(rawRoute, routesMap);
    if (route) routes.add(normalizePath(route));
  }
  return [...routes].sort();
}

export function parseNavTargets(source, routesMap) {
  const targets = new Set();
  // Match string literal targets
  for (const [, , target] of source.matchAll(
    /\bto\s*[:=]\s*(["'])(\/.*?)\1/g,
  )) {
    targets.add(normalizePath(target.split(/[?#]/)[0]));
  }
  // Match ROUTES.* references
  if (routesMap) {
    for (const [, ref] of source.matchAll(/\bto\s*[:=]\s*(ROUTES\.[\w.]+)/g)) {
      const resolved = routesMap.get(ref.slice(7));
      if (resolved) targets.add(normalizePath(resolved));
    }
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
  routesPath = DEFAULTS.routesPath,
} = {}) {
  const routesSource = fs.readFileSync(routesPath, "utf8");
  const routesMap = parseRoutesConstants(routesSource);
  const liveRoutes = parseRouteSource(
    fs.readFileSync(appPath, "utf8"),
    routesSource,
  );
  const manifest = parseManifestText(fs.readFileSync(inventoryPath, "utf8"));
  const navTargets = [
    ...new Set(
      navSources.flatMap((file) =>
        parseNavTargets(fs.readFileSync(file, "utf8"), routesMap),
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
