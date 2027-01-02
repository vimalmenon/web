import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export const DEFAULTS = {
  appPath: "apps/admin/src/App.tsx",
  routesPath: "apps/admin/src/routes.ts",
  pagesDir: "apps/admin/src/pages",
  inventoryPath: "apps/admin/route-inventory.json",
};

function normalizePath(value) {
  const withLeadingSlash = `/${value.trim().replace(/^\/+/, "")}`;
  return withLeadingSlash === "/" ? "/" : withLeadingSlash.replace(/\/+$/, "");
}

function normalizeText(value) {
  return value.replace(/\s+/g, " ").trim();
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

function literalValue(value) {
  const text = value.trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'")) ||
    (text.startsWith("`") && text.endsWith("`"))
  ) {
    return text.slice(1, -1);
  }
  if (text.startsWith("{") && text.endsWith("}")) {
    const inner = text.slice(1, -1).trim();
    if (
      (inner.startsWith('"') && inner.endsWith('"')) ||
      (inner.startsWith("'") && inner.endsWith("'")) ||
      (inner.startsWith("`") && inner.endsWith("`"))
    ) {
      return inner.slice(1, -1);
    }
  }
  return null;
}

function findMatching(source, start, open = "[", close = "]") {
  let depth = 0;
  let quote = null;
  for (let index = start; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === "\\") index += 1;
      else if (character === quote) quote = null;
      continue;
    }
    if (character === "'" || character === '"' || character === "`") {
      quote = character;
    } else if (character === open) {
      depth += 1;
    } else if (character === close && --depth === 0) {
      return source.slice(start, index + 1);
    }
  }
  return "";
}

export function parseRouteElements(appSource, routesSource) {
  const routes = new Map();
  
  // Parse ROUTES constant from routes.ts
  const routesMap = routesSource ? parseRoutesConstants(routesSource) : new Map();
  
  for (const startMatch of appSource.matchAll(/<Route\b/g)) {
    let braceDepth = 0;
    let end = -1;
    for (
      let index = startMatch.index;
      index < appSource.length - 1;
      index += 1
    ) {
      if (appSource[index] === "{") braceDepth += 1;
      if (appSource[index] === "}") braceDepth = Math.max(0, braceDepth - 1);
      if (braceDepth === 0 && appSource.slice(index, index + 2) === "/>") {
        end = index + 2;
        break;
      }
    }
    if (end < 0) continue;
    const attributes = appSource.slice(
      startMatch.index + startMatch[0].length,
      end - 2,
    );
    
    // Match both string literals and JSX expressions
    const pathMatch = attributes.match(/\bpath\s*=\s*(?:(["'])(.*?)\1|{([^}]+)})/s);
    const elementMatch = attributes.match(
      /\belement\s*=\s*\{\s*<\s*([A-Za-z_$][\w$]*)\b[^>]*\/?\s*>\s*\}/s,
    );
    if (!pathMatch || !elementMatch) continue;
    
    // pathMatch[2] is for string literals, pathMatch[3] is for JSX expressions
    const rawPath = (pathMatch[2] || pathMatch[3] || "").trim();
    if (!rawPath || rawPath === "*") continue;
    
    // Resolve ROUTES.* references
    const resolvedPath = resolveRouteReference(rawPath, routesMap);
    if (!resolvedPath) continue;
    
    const routePath = normalizePath(resolvedPath);
    const component = elementMatch[1];
    if (routePath === "/" && component === "Navigate") continue;
    if (routePath === "*" || component === "Navigate") continue;
    routes.set(routePath, { path: routePath, component });
  }
  return [...routes.values()].sort((left, right) =>
    left.path.localeCompare(right.path),
  );
}

function resolveImportFile(basePath, pagesDir, importedPath) {
  const relative = importedPath.replace(/^\.\/pages\/?/, "");
  const candidates = [
    path.join(pagesDir, relative),
    path.join(pagesDir, `${relative}.tsx`),
    path.join(pagesDir, `${relative}.ts`),
    path.join(pagesDir, `${relative}.js`),
    path.join(pagesDir, `${relative}.mjs`),
    path.join(pagesDir, relative, "index.tsx"),
    path.join(pagesDir, relative, "index.ts"),
  ];
  return candidates.find((candidate) => {
    try {
      return fs.statSync(candidate).isFile();
    } catch {
      return false;
    }
  });
}

export function resolveComponentSources(appSource, routesSource, pagesDir) {
  const components = new Set(
    parseRouteElements(appSource, routesSource).map(({ component }) => component),
  );
  const result = new Map();
  const importPattern =
    /import\s+(?:(?:([A-Za-z_$][\w$]*)\s*,\s*)?\{([^}]+)\}|([A-Za-z_$][\w$]*))\s+from\s+(['"])(\.\/pages(?:\/[^'"]*)?)\4/g;
  for (const match of appSource.matchAll(importPattern)) {
    const imported = [];
    if (match[1]) imported.push(match[1]);
    if (match[3]) imported.push(match[3]);
    if (match[2]) {
      for (const entry of match[2].split(",")) {
        const name = entry
          .trim()
          .split(/\s+as\s+/)
          .at(-1);
        if (name && !name.startsWith("type ")) imported.push(name);
      }
    }
    const filePath = resolveImportFile(
      path.join(pagesDir, "..", "App.tsx"),
      pagesDir,
      match[5],
    );
    if (!filePath) continue;
    const source = fs.readFileSync(filePath, "utf8");
    for (const component of imported) {
      if (components.has(component))
        result.set(component, { filePath, source });
    }
  }
  return result;
}

export function extractPrimaryHeading(pageSource) {
  const pageHeader = pageSource.match(
    /<PageHeader\b[^>]*?\btitle\s*=\s*((?:"[^"]*"|'[^']*'|`[^`]*`|\{\s*(?:"[^"]*"|'[^']*'|`[^`]*`)\s*\}))/s,
  );
  if (pageHeader) return normalizeText(literalValue(pageHeader[1]));
  const heading = pageSource.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/i);
  if (!heading) return null;
  const text = normalizeText(heading[1].replace(/<[^>]+>/g, " "));
  return text || null;
}

function labelsFromArray(arraySource) {
  const labels = [];
  for (const match of arraySource.matchAll(/\blabel\s*:\s*(['"])(.*?)\1/g)) {
    labels.push(normalizeText(match[2]));
  }
  return [...new Set(labels)].filter(Boolean).sort();
}

export function extractKpiStrip(pageSource) {
  const strip = pageSource.match(
    /<KpiStrip\b[\s\S]*?(?:\/>|>[\s\S]*?<\/KpiStrip>)/,
  );
  if (!strip) return [];
  let labels = [];
  const itemsStart = strip[0].search(/\bitems\s*=\s*\{/);
  if (itemsStart >= 0) {
    const braceStart = strip[0].indexOf("{", itemsStart);
    const expression = findMatching(strip[0], braceStart, "{", "}");
    const value = expression.slice(1, -1).trim();
    if (/^[A-Za-z_$][\w$]*$/.test(value)) {
      const declaration = pageSource.match(
        new RegExp(`\\b(?:const|let)\\s+${value}\\s*=\\s*\\[`),
      );
      if (declaration) {
        const array = findMatching(
          pageSource,
          declaration.index + declaration[0].length - 1,
        );
        labels = labelsFromArray(array);
      }
    } else if (value.startsWith("[")) {
      labels = labelsFromArray(findMatching(value, 0));
    }
  }
  return labels.length ? labels : ["KpiStrip"];
}

function importBindings(specifier) {
  const names = [];
  const trimmed = specifier.trim();
  if (trimmed.startsWith("type ")) return names;
  const withoutTypes = trimmed.replace(/\btype\s+[A-Za-z_$][\w$]*\s*,?/g, "");
  const brace = withoutTypes.match(/\{([^}]+)\}/);
  if (brace) {
    for (const part of brace[1].split(",")) {
      const name = part.trim().split(/\s+as\s+/)[0];
      if (name && !name.startsWith("type ")) names.push(name);
    }
  }
  const defaultName = withoutTypes.match(/^([A-Za-z_$][\w$]*)\s*(?:,|$)/);
  if (defaultName) names.push(defaultName[1]);
  return names;
}

function isCalled(source, name) {
  return new RegExp(`\\b${name.replace("$", "\\$")}\\s*\\(`).test(source);
}

const DATA_SOURCE_PREFIXES = [
  "get",
  "list",
  "search",
  "query",
  "fetch",
  "ask",
  "suggest",
  "create",
  "update",
  "delete",
  "set",
  "put",
  "patch",
  "run",
  "complete",
  "transition",
  "pick",
  "reorder",
  "ack",
  "mute",
  "snooze",
  "clone",
  "rollback",
  "sync",
  "generate",
  "answer",
  "decide",
  "check",
  "enhance",
  "advance",
  "back",
  "revise",
  "apply",
  "preview",
  "activate",
  "rename",
  "remove",
  "upload",
  "send",
  "focus",
  "clear",
];

export function isDataSourceName(name) {
  if (name.startsWith("use") && /^[A-Z]/.test(name.slice(3))) return true;
  return DATA_SOURCE_PREFIXES.some(
    (prefix) =>
      name === prefix ||
      (name.startsWith(prefix) && /^[A-Z]/.test(name.slice(prefix.length))),
  );
}

function resolveLocalImport(filePath, importedPath) {
  const base = path.resolve(path.dirname(filePath), importedPath);
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.mjs`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ]) {
    if (!candidate.includes(`${path.sep}node_modules${path.sep}`)) {
      try {
        if (fs.statSync(candidate).isFile()) return candidate;
      } catch {
        // Missing optional local imports are ignored.
      }
    }
  }
  return null;
}

export function extractDataSources(filePath, source, options = {}) {
  const visited = options.visited ?? new Set();
  const root = options.root ?? path.resolve(filePath, "../../../..");
  const absolutePath = path.resolve(filePath);
  if (
    visited.has(absolutePath) ||
    /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(absolutePath)
  ) {
    return new Set();
  }
  visited.add(absolutePath);
  const sources = new Set();
  const importPattern =
    /import\s+(?!type\b)([\s\S]*?)\s+from\s+(['"])([^'"]+)\2\s*;?/g;
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[1].replace(/\s+/g, " ");
    const importedNames = importBindings(specifier);
    const modulePath = match[3];
    if (/^(?:\.\.\/|\.\/)lib\/([^/]+)$/.test(modulePath)) {
      const moduleName = modulePath.match(/lib\/([^/]+)$/)[1];
      for (const name of importedNames) {
        if (isDataSourceName(name) && isCalled(source, name)) {
          sources.add(`${moduleName}.${name}`);
        }
      }
    } else if (modulePath.startsWith(".")) {
      const localFile = resolveLocalImport(filePath, modulePath);
      if (localFile) {
        let localSource = "";
        try {
          localSource = fs.readFileSync(localFile, "utf8");
        } catch {
          localSource = "";
        }
        for (const item of extractDataSources(localFile, localSource, {
          root,
          visited,
        })) {
          sources.add(item);
        }
      }
    }
  }
  return sources;
}

function readPage(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

export function buildRouteOverlapReport({
  root = REPO_ROOT,
  appPath,
  routesPath,
  pagesDir,
  inventoryPath,
} = {}) {
  const resolveRootPath = (value, fallback) =>
    path.resolve(root, value ?? fallback);
  const appFile = resolveRootPath(appPath, DEFAULTS.appPath);
  const routesFile = resolveRootPath(routesPath, DEFAULTS.routesPath);
  const pages = resolveRootPath(pagesDir, DEFAULTS.pagesDir);
  const inventoryFile = resolveRootPath(inventoryPath, DEFAULTS.inventoryPath);
  const appSource = fs.readFileSync(appFile, "utf8");
  let routesSource = "";
  try {
    routesSource = fs.readFileSync(routesFile, "utf8");
  } catch {
    // routes.ts may not exist in test fixtures
  }
  const manifest = JSON.parse(fs.readFileSync(inventoryFile, "utf8"));
  if (!manifest || !Array.isArray(manifest.routes)) {
    throw new Error("invalid manifest: expected an object with a routes array");
  }
  const routeElements = parseRouteElements(appSource, routesSource);
  const components = resolveComponentSources(appSource, routesSource, pages);
  const classifications = new Map(
    manifest.routes
      .filter((entry) => entry && typeof entry.path === "string")
      .map((entry) => [
        normalizePath(entry.path),
        entry.classification || "unclassified",
      ]),
  );
  const liveRoutes = routeElements.map(({ path: routePath, component }) => {
    const resolved = components.get(component);
    const source = resolved?.source ?? "";
    return {
      path: routePath,
      component,
      primaryHeading: extractPrimaryHeading(source),
      kpiStrip: extractKpiStrip(source),
      dataSources: extractDataSources(
        resolved?.filePath ?? path.join(pages, `${component}.tsx`),
        source,
        { root },
      ),
    };
  });
  const overlapCandidates = [];
  for (let left = 0; left < liveRoutes.length; left += 1) {
    for (let right = left + 1; right < liveRoutes.length; right += 1) {
      const a = liveRoutes[left];
      const b = liveRoutes[right];
      const sharedHeading =
        a.primaryHeading &&
        b.primaryHeading &&
        normalizeText(a.primaryHeading).toLowerCase() ===
          normalizeText(b.primaryHeading).toLowerCase()
          ? a.primaryHeading
          : null;
      const realKpis = (items) => items.some((item) => item !== "KpiStrip");
      const sharedKpiStrip =
        a.kpiStrip.length &&
        b.kpiStrip.length &&
        (realKpis(a.kpiStrip) || a.kpiStrip.includes("KpiStrip")) &&
        (realKpis(b.kpiStrip) || b.kpiStrip.includes("KpiStrip")) &&
        JSON.stringify(a.kpiStrip) === JSON.stringify(b.kpiStrip)
          ? a.kpiStrip
          : [];
      const sharedDataSources = [...a.dataSources]
        .filter((item) => b.dataSources.has(item))
        .sort();
      const reasons = [];
      if (sharedHeading) reasons.push("shared-heading");
      if (sharedKpiStrip.length) reasons.push("shared-kpi-strip");
      if (sharedDataSources.length) reasons.push("shared-data-source");
      if (!reasons.length) continue;
      overlapCandidates.push({
        routes: [a.path, b.path],
        classifications: {
          [a.path]: classifications.get(a.path) ?? "unclassified",
          [b.path]: classifications.get(b.path) ?? "unclassified",
        },
        reasons,
        sharedHeading,
        sharedKpiStrip,
        sharedDataSources,
        classificationHint:
          "Candidate for merge/redirect — review the keep/merge/redirect/retire classification",
      });
    }
  }
  return {
    schemaVersion: 1,
    routesAnalyzed: liveRoutes.length,
    overlapCandidates,
  };
}

export function formatOverlapReport(report) {
  const candidates = report.overlapCandidates;
  const lines = [
    `Route overlap audit — ${report.routesAnalyzed} live routes analyzed, ${candidates.length} overlap candidate(s).`,
  ];
  if (!candidates.length) return `${lines[0]}\nNo overlapping routes detected.`;
  for (const candidate of candidates) {
    const [left, right] = candidate.routes;
    const details = [];
    if (candidate.sharedHeading)
      details.push(`shared heading "${candidate.sharedHeading}"`);
    if (
      candidate.sharedKpiStrip.length &&
      !candidate.sharedKpiStrip.every((item) => item === "KpiStrip")
    ) {
      details.push(`shared KPI strip: ${candidate.sharedKpiStrip.join(", ")}`);
    } else if (candidate.sharedKpiStrip.length) {
      details.push("shared KPI strip");
    }
    if (candidate.sharedDataSources.length) {
      details.push(
        `shared data source: ${candidate.sharedDataSources.join(", ")}`,
      );
    }
    lines.push(
      `- ${left} (${candidate.classifications[left]}) ~ ${right} (${candidate.classifications[right]}): ${details.join("; ")}`,
    );
  }
  return lines.join("\n");
}

function parseArgs(argv) {
  const options = { root: REPO_ROOT, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const match = argument.match(/^--(root|out)(?:=(.*))?$/);
    if (match) {
      options[match[1]] = match[2] ?? argv[++index];
    } else if (argument === "--json") {
      options.json = true;
    }
  }
  return options;
}

export function runCli(
  argv = process.argv.slice(2),
  io = { stdout: console.log, stderr: console.error },
) {
  const options = parseArgs(argv);
  try {
    const report = buildRouteOverlapReport({
      root: path.resolve(options.root),
    });
    const output = options.json
      ? JSON.stringify(report, null, 2)
      : formatOverlapReport(report);
    if (options.out) {
      const outputPath = path.resolve(options.out);
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
    }
    io.stdout(output);
    return 0;
  } catch (error) {
    io.stderr(
      `route-overlap-audit: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 2;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = runCli();
}
