/**
 * Usage: node scripts/aggregate-violating-components.mjs [path]
 * Default input (relative to cwd): apps/admin/docs/component-audit-results.json
 *
 * The JSON artifact is either an array of audit entries:
 * [{"stub":"apps/admin/src/components/Foo.tsx","violations":[{"rule":"fixed-pixel-width","detail":"..."}]}]
 * Or a map keyed by stub path:
 * {"apps/admin/src/components/Foo.tsx":{"violations":["fixed-pixel-width"]}}
 *
 * Stub paths must be non-empty strings. Each violations array contains strings
 * or objects; entries with empty arrays are omitted from the output.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function aggregateViolatingComponents(artifact) {
  if (artifact === null || typeof artifact !== "object") {
    throw new Error("Audit artifact must be an array or an object map");
  }

  const entries = Array.isArray(artifact)
    ? Array.from(artifact, (entry) => [entry?.stub, entry])
    : Object.entries(artifact);
  const violating = [];

  for (const [index, [stub, entry]] of entries.entries()) {
    if (typeof stub !== "string" || !stub.trim()) {
      throw new Error(
        `Audit entry at index ${index} must have a non-empty stub path`,
      );
    }
    const violations = entry?.violations;
    if (!Array.isArray(violations)) {
      throw new Error(`Audit entry for "${stub}" must have a violations array`);
    }
    for (const violation of violations) {
      if (
        typeof violation !== "string" &&
        (violation === null ||
          typeof violation !== "object" ||
          Array.isArray(violation))
      ) {
        throw new Error(`Violations for "${stub}" must be strings or objects`);
      }
    }
    if (violations.length) violating.push([stub, violations]);
  }

  violating.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(violating);
}

export function readAuditArtifact(filePath) {
  let contents;
  try {
    contents = readFileSync(filePath, "utf8");
  } catch (error) {
    throw new Error(
      `Cannot read audit artifact "${filePath}": ${error.message}`,
      {
        cause: error,
      },
    );
  }
  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new Error(
      `Invalid JSON in audit artifact "${filePath}": ${error.message}`,
      {
        cause: error,
      },
    );
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const artifact = readAuditArtifact(
      process.argv[2] ?? "apps/admin/docs/component-audit-results.json",
    );
    console.log(
      JSON.stringify(aggregateViolatingComponents(artifact), null, 2),
    );
  } catch (error) {
    console.error(`aggregate-violating-components: ${error.message}`);
    process.exitCode = 1;
  }
}
