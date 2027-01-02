import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const DEFAULTS = {
  appPath: path.join(REPO_ROOT, "apps/admin/src/App.tsx"),
  routesPath: path.join(REPO_ROOT, "apps/admin/src/routes.ts"),
  redirectsPath: path.join(REPO_ROOT, "apps/admin/src/routes/redirects.tsx"),
  inventoryPath: path.join(REPO_ROOT, "apps/admin/route-inventory.json"),
};
export const CLASSIFICATIONS = ["keep", "merge", "redirect", "retire"];
export const TARGET_REQUIRED = new Set(["merge", "redirect"]);

function normalizePath(value) {
  const withLeadingSlash = `/${value.trim().replace(/^\/+/, "")}`;
  return withLeadingSlash === "/" ? "/" : withLeadingSlash.replace(/\/+$/, "");
}

// Parses the admin router's App.tsx <Route> declarations directly and scans no other files.
export function parseRouteSource(source, routesSource) {
  const routes = new Set();
  // Match both string literals (single and double quotes) and JSX expressions
  const routePattern =
    /<Route\b[^>]*?\bpath\s*=\s*(?:"([^"]+)"|'([^']+)'|{([^}]+)})[^>]*>/gs;

  // Build a map of ROUTES.* references from routes.ts
  const routesMap = parseRoutesConstants(routesSource);

  for (const match of source.matchAll(routePattern)) {
    // match[1] is for double-quoted strings, match[2] for single-quoted, match[3] for JSX expressions
    const rawRoute = (match[1] || match[2] || match[3] || "").trim();
    if (!rawRoute || rawRoute === "*") continue;

    // Resolve ROUTES.* references
    const route = resolveRouteReference(rawRoute, routesMap);
    if (route) routes.add(normalizePath(route));
  }

  return [...routes].sort();
}

// Parse ROUTES constant object from source code
function parseRoutesConstants(source) {
  const map = new Map();
  const routesMatch =
    /export\s+const\s+ROUTES\s*=\s*\{([\s\S]*?)\}\s+as\s+const/.exec(source);
  if (!routesMatch) return map;

  const routesBody = routesMatch[1];

  // Parse nested structure
  const parseObject = (text, prefix = "") => {
    // First, find and process all nested objects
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

    // Then, match simple key-value pairs that are NOT inside nested objects
    const simplePattern = /(\w+)\s*:\s*'([^']+)'/g;
    for (const match of text.matchAll(simplePattern)) {
      // Check if this match is inside a nested object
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

// Resolve a route reference like "ROUTES.HOME" or "/literal/path"
function resolveRouteReference(rawRoute, routesMap) {
  // If it's a ROUTES.* reference, look it up
  if (rawRoute.startsWith("ROUTES.")) {
    return routesMap.get(rawRoute.slice(7)) || null;
  }
  // If it starts with /, it's a literal path
  if (rawRoute.startsWith("/")) {
    return rawRoute;
  }
  // Otherwise it's a variable reference (not a ROUTES.* reference), skip it
  return null;
}

export function parseRedirectSource(source) {
  const redirects = [];
  const entryPattern =
    /{\s*[\s\S]*?\bfrom\s*:\s*(["'])(.*?)\1[\s\S]*?\bto\s*:\s*(["'])(.*?)\3[\s\S]*?}/g;

  for (const match of source.matchAll(entryPattern)) {
    redirects.push({ from: normalizePath(match[2]), to: match[4].trim() });
  }

  return redirects.sort((left, right) => left.from.localeCompare(right.from));
}

export function parseManifestText(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch (error) {
    throw new Error(`invalid manifest JSON: ${error.message}`);
  }

  if (
    !manifest ||
    typeof manifest !== "object" ||
    !Array.isArray(manifest.routes)
  ) {
    throw new Error("invalid manifest: expected an object with a routes array");
  }

  return manifest;
}

export function validateInventory({ liveRoutes, manifest, redirects }) {
  const knownRoutes = [
    ...new Set([
      ...liveRoutes.filter((route) => route !== "*"),
      ...redirects.map(({ from }) => from),
    ]),
  ].sort();
  const redirectMap = Object.fromEntries(
    redirects.map(({ from, to }) => [from, to]),
  );
  const redirectPaths = new Set(redirects.map(({ from }) => from));
  const findings = [];
  const manifestPaths = new Set();

  for (const entry of manifest.routes) {
    const rawPath = entry && typeof entry === "object" ? entry.path : undefined;
    if (typeof rawPath !== "string" || rawPath.trim() === "") {
      findings.push({
        path: "(manifest)",
        field: "path",
        reason: "manifest entry missing path",
      });
      continue;
    }

    const routePath = normalizePath(rawPath);
    if (manifestPaths.has(routePath)) {
      findings.push({
        path: routePath,
        field: "path",
        reason: "duplicate manifest entry",
      });
    }
    manifestPaths.add(routePath);

    if (!knownRoutes.includes(routePath)) {
      findings.push({
        path: routePath,
        field: "path",
        reason: "stale entry (removed route)",
      });
    }

    if (typeof entry.navGroup !== "string" || entry.navGroup.trim() === "") {
      findings.push({
        path: routePath,
        field: "navGroup",
        reason: "missing nav-group",
      });
    }

    if (typeof entry.owner !== "string" || entry.owner.trim() === "") {
      findings.push({
        path: routePath,
        field: "owner",
        reason: "missing owner",
      });
    }

    const classification = entry.classification;
    if (typeof classification !== "string" || classification.trim() === "") {
      findings.push({
        path: routePath,
        field: "classification",
        reason: "missing classification",
      });
      continue;
    }

    if (!CLASSIFICATIONS.includes(classification)) {
      findings.push({
        path: routePath,
        field: "classification",
        reason: `invalid classification "${classification}"`,
      });
      continue;
    }

    if (
      TARGET_REQUIRED.has(classification) &&
      (typeof entry.target !== "string" || entry.target.trim() === "")
    ) {
      findings.push({
        path: routePath,
        field: "target",
        reason: `missing target for ${classification}`,
      });
    }

    if (
      redirectPaths.has(routePath) &&
      classification === "redirect" &&
      typeof entry.target === "string" &&
      entry.target.trim() !== "" &&
      entry.target !== redirectMap[routePath]
    ) {
      findings.push({
        path: routePath,
        field: "target",
        reason: `redirect target mismatch (expected ${redirectMap[routePath]})`,
      });
    }
  }

  for (const routePath of knownRoutes) {
    if (!manifestPaths.has(routePath)) {
      findings.push({
        path: routePath,
        field: "manifestEntry",
        reason: "missing manifest entry",
      });
    }
  }

  const seen = new Set();
  return findings
    .sort(
      (left, right) =>
        left.path.localeCompare(right.path) ||
        left.reason.localeCompare(right.reason),
    )
    .filter((finding) => {
      const key = `${finding.path}\u0000${finding.field}\u0000${finding.reason}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function formatFindings(findings) {
  return findings
    .map(({ path: routePath, reason }) => `${routePath}: ${reason}`)
    .join("\n");
}

function resolveInput(input, fallback) {
  if (input === undefined) return fallback;
  return path.isAbsolute(input) ? input : path.resolve(process.cwd(), input);
}

export function runCheck({
  appPath,
  inventoryPath,
  redirectsPath,
  routesPath,
} = {}) {
  const paths = {
    appPath: resolveInput(appPath, DEFAULTS.appPath),
    routesPath: resolveInput(routesPath, DEFAULTS.routesPath),
    redirectsPath: resolveInput(redirectsPath, DEFAULTS.redirectsPath),
    inventoryPath: resolveInput(inventoryPath, DEFAULTS.inventoryPath),
  };

  try {
    const routesSource = fs.readFileSync(paths.routesPath, "utf8");
    const liveRoutes = parseRouteSource(
      fs.readFileSync(paths.appPath, "utf8"),
      routesSource,
    );
    const redirects = parseRedirectSource(
      fs.readFileSync(paths.redirectsPath, "utf8"),
    );
    const manifest = parseManifestText(
      fs.readFileSync(paths.inventoryPath, "utf8"),
    );
    const findings = validateInventory({ liveRoutes, redirects, manifest });
    const routeCount = new Set([
      ...liveRoutes,
      ...redirects.map(({ from }) => from),
    ]).size;
    const output =
      findings.length === 0
        ? `Route inventory check passed: ${routeCount} routes classified (${liveRoutes.length} live, ${redirects.length} redirect).`
        : `${formatFindings(findings)}\nRoute inventory check failed: ${findings.length} finding(s).`;

    return {
      ok: findings.length === 0,
      findings,
      routeCount,
      liveCount: liveRoutes.length,
      redirectCount: redirects.length,
      output,
      exitCode: findings.length === 0 ? 0 : 1,
    };
  } catch (error) {
    const finding = {
      path: path.basename(paths.inventoryPath),
      field: "manifest",
      reason: error instanceof Error ? error.message : String(error),
    };
    return {
      ok: false,
      findings: [finding],
      routeCount: 0,
      liveCount: 0,
      redirectCount: 0,
      output: `${formatFindings([finding])}\nRoute inventory check failed: 1 finding(s).`,
      exitCode: 1,
    };
  }
}

export function main(argv = process.argv.slice(2)) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const match = argument.match(/^--(app|redirects|inventory)(?:=(.*))?$/);
    if (!match) continue;
    const key = `${match[1]}Path`;
    options[key] = match[2] ?? argv[++index];
  }

  const result = runCheck(options);
  console.log(result.output);
  return result.exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main();
}
