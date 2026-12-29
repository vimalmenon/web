#!/usr/bin/env node
/**
 * Evidence section helper (COM-1068).
 *
 * Provides constants and an idempotent function to replace the vitest section
 * in the combined evidence file. Re-runs never duplicate the section.
 */
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";

export const EVIDENCE_FILE_PATH = fileURLToPath(
  new URL("../apps/admin/compliance-evidence.txt", import.meta.url),
);

export const VITEST_START_MARKER = "## Vitest Evidence";
export const VITEST_END_MARKER = "## Grep Evidence";
export const GREP_START_MARKER = "## Grep Evidence";

/**
 * Replaces the vitest section in the evidence file with new content, or appends
 * it if no vitest section exists. Idempotent: calling twice with the same
 * content leaves exactly one vitest section.
 *
 * @param {string} vitestContent - The new vitest section content (without markers)
 * @param {string} [filePath] - Optional file path (defaults to EVIDENCE_FILE_PATH)
 * @returns {void}
 */
export function replaceVitestSection(
  vitestContent,
  filePath = EVIDENCE_FILE_PATH,
) {
  let fileContent;
  try {
    fileContent = readFileSync(filePath, "utf8");
  } catch {
    // If file doesn't exist, start with empty content
    fileContent = "";
  }

  const startIndex = fileContent.indexOf(VITEST_START_MARKER);
  const endIndex = fileContent.indexOf(VITEST_END_MARKER);

  const newSection = `\n\n${VITEST_START_MARKER}\n\n${vitestContent}\n`;

  if (startIndex !== -1 && endIndex !== -1) {
    // Replace existing vitest section
    const before = fileContent.substring(0, startIndex);
    const after = fileContent.substring(endIndex);
    fileContent = before + newSection + after;
  } else if (startIndex !== -1) {
    // Vitest section exists but no grep section - replace to end of file
    const before = fileContent.substring(0, startIndex);
    fileContent = before + newSection;
  } else if (endIndex !== -1) {
    // No vitest section but grep section exists - insert before grep
    const before = fileContent.substring(0, endIndex);
    const after = fileContent.substring(endIndex);
    fileContent = before + newSection + after;
  } else {
    // No sections exist - append
    fileContent = fileContent + newSection;
  }

  writeFileSync(filePath, fileContent, "utf8");
}

/**
 * Replaces the grep section in the evidence file with new content, or appends
 * it if no grep section exists. Idempotent: calling twice with the same
 * content leaves exactly one grep section.
 *
 * @param {string} grepContent - The new grep section content (without marker)
 * @param {string} [filePath] - Optional file path (defaults to EVIDENCE_FILE_PATH)
 * @returns {void}
 */
export function replaceGrepSection(grepContent, filePath = EVIDENCE_FILE_PATH) {
  let fileContent;
  try {
    fileContent = readFileSync(filePath, "utf8");
  } catch {
    fileContent = "";
  }

  const startIndex = fileContent.indexOf(GREP_START_MARKER);
  const newSection = `\n\n${GREP_START_MARKER}\n\n${grepContent}\n`;

  if (startIndex !== -1) {
    fileContent = fileContent.substring(0, startIndex) + newSection;
  } else {
    fileContent = fileContent + newSection;
  }

  writeFileSync(filePath, fileContent, "utf8");
}
