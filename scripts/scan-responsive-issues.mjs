#!/usr/bin/env node

/**
 * Responsive Design Issue Detector
 * Scans React components for responsive design issues and generates a JSON report.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMPONENTS_DIR = path.join(__dirname, '../apps/admin/src/components');
const OUTPUT_FILE = path.join(__dirname, '../docs/responsive-issues.json');

// Tailwind breakpoints
const BREAKPOINTS = ['sm', 'md', 'lg', 'xl', '2xl'];

// Patterns that indicate hardcoded dimensions (problematic for responsive design)
const HARDCODED_WIDTH_PATTERNS = [
  /w-\[\d+px\]/g,           // w-[500px]
  /w-\d+\/\d+/g,            // w-1/2, w-2/3 (fixed fractions can be problematic)
  /min-w-\[\d+px\]/g,       // min-w-[500px]
  /max-w-\[\d+px\]/g,       // max-w-[500px]
  /width:\s*['"]?\d+px/g,   // inline style width: 500px
];

const HARDCODED_HEIGHT_PATTERNS = [
  /h-\[\d+px\]/g,           // h-[500px]
  /h-\d+\/\d+/g,            // h-1/2, h-2/3
  /min-h-\[\d+px\]/g,       // min-h-[500px]
  /max-h-\[\d+px\]/g,       // max-h-[500px]
  /height:\s*['"]?\d+px/g,  // inline style height: 500px
];

// Small text patterns (<14px)
const SMALL_TEXT_PATTERNS = [
  /text-\[1[0-3]px\]/g,     // text-[10px], text-[11px], text-[12px], text-[13px]
  /text-xs/g,               // text-xs is 12px
];

// Touch target patterns (should be min 44x44px)
const TOUCH_TARGET_ELEMENTS = [
  /<button/g,
  /<a\s/g,
  /<input/g,
  /<select/g,
  /<textarea/g,
];

// Responsive class patterns
const RESPONSIVE_CLASS_PATTERN = /(sm:|md:|lg:|xl:|2xl:)/g;

/**
 * Extract component name from file path
 */
function getComponentName(filePath) {
  const basename = path.basename(filePath, '.tsx');
  return basename.replace(/\.test$/, '');
}

/**
 * Check for hardcoded widths
 */
function findHardcodedWidths(content) {
  const issues = [];
  
  for (const pattern of HARDCODED_WIDTH_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      for (const match of matches) {
        issues.push({
          type: 'hardcoded_width',
          value: match,
          severity: 'high',
          message: `Hardcoded width "${match}" may break on small screens`,
          suggestion: 'Use responsive width classes (w-full, w-auto, sm:w-1/2, etc.)',
        });
      }
    }
  }
  
  return issues;
}

/**
 * Check for hardcoded heights
 */
function findHardcodedHeights(content) {
  const issues = [];
  
  for (const pattern of HARDCODED_HEIGHT_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      for (const match of matches) {
        issues.push({
          type: 'hardcoded_height',
          value: match,
          severity: 'medium',
          message: `Hardcoded height "${match}" may break on small screens`,
          suggestion: 'Use responsive height classes (h-auto, min-h-screen, etc.)',
        });
      }
    }
  }
  
  return issues;
}

/**
 * Check for small text
 */
function findSmallText(content) {
  const issues = [];
  
  for (const pattern of SMALL_TEXT_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) {
      for (const match of matches) {
        issues.push({
          type: 'small_text',
          value: match,
          severity: 'medium',
          message: `Small text "${match}" may be hard to read on mobile`,
          suggestion: 'Use text-sm (14px) or larger for mobile readability',
        });
      }
    }
  }
  
  return issues;
}

/**
 * Check for missing responsive classes
 */
function findMissingResponsiveClasses(content, lines) {
  const issues = [];
  
  // Check if file uses any responsive classes
  const hasResponsiveClasses = RESPONSIVE_CLASS_PATTERN.test(content);
  
  // Check if file has layout-related classes but no responsive variants
  const hasLayoutClasses = /\b(w-|h-|p-|m-|flex|grid|text-)/.test(content);
  
  if (hasLayoutClasses && !hasResponsiveClasses && lines > 50) {
    issues.push({
      type: 'missing_responsive_classes',
      value: 'no responsive breakpoints',
      severity: 'medium',
      message: 'Component has layout classes but no responsive variants (sm:, md:, lg:, xl:)',
      suggestion: 'Add responsive variants for different screen sizes',
    });
  }
  
  return issues;
}

/**
 * Check for potential overflow issues
 */
function findOverflowIssues(content) {
  const issues = [];
  
  // Check for fixed widths without overflow handling
  const hasFixedWidth = /w-\[\d+px\]|min-w-\[\d+px\]/.test(content);
  const hasOverflowHandling = /overflow-|truncate|max-w-/.test(content);
  
  if (hasFixedWidth && !hasOverflowHandling) {
    issues.push({
      type: 'potential_overflow',
      value: 'fixed width without overflow handling',
      severity: 'high',
      message: 'Fixed width without overflow handling may cause horizontal scroll',
      suggestion: 'Add overflow-hidden, overflow-x-auto, truncate, or max-w-full',
    });
  }
  
  return issues;
}

/**
 * Check for touch target sizes
 */
function findTouchTargetIssues(content) {
  const issues = [];
  
  // Check for buttons/links without min size
  for (const pattern of TOUCH_TARGET_ELEMENTS) {
    const matches = [...content.matchAll(pattern)];
    
    for (const match of matches) {
      // Look ahead for size classes
      const contextStart = match.index;
      const contextEnd = Math.min(contextStart + 500, content.length);
      const context = content.slice(contextStart, contextEnd);
      
      // Check if there's a min size class
      const hasMinSize = /min-h-1[1-9]|min-h-\[4[4-9]px\]|min-h-\[5\dpx\]|h-1[1-9]|h-\[4[4-9]px\]/.test(context);
      
      if (!hasMinSize) {
        const element = match[0].replace(/<|>/g, '').trim();
        issues.push({
          type: 'small_touch_target',
          value: element,
          severity: 'high',
          message: `${element} may have touch target < 44px`,
          suggestion: 'Add min-h-11 (44px) for mobile touch targets',
        });
      }
    }
  }
  
  return issues;
}

/**
 * Scan a single file
 */
async function scanFile(filePath) {
  const content = await fs.readFile(filePath, 'utf-8');
  const lines = content.split('\n').length;
  const name = getComponentName(filePath);
  
  const issues = [
    ...findHardcodedWidths(content),
    ...findHardcodedHeights(content),
    ...findSmallText(content),
    ...findMissingResponsiveClasses(content, lines),
    ...findOverflowIssues(content),
    ...findTouchTargetIssues(content),
  ];
  
  return {
    name,
    path: path.relative(COMPONENTS_DIR, filePath),
    lines,
    issues,
    issueCount: issues.length,
  };
}

/**
 * Scan all components
 */
async function scanComponents() {
  const results = [];
  
  async function scanDir(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory()) {
        if (!entry.name.includes('test') && !entry.name.includes('__')) {
          await scanDir(fullPath);
        }
      } else if (entry.isFile() && entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) {
        const result = await scanFile(fullPath);
        if (result.issueCount > 0) {
          results.push(result);
        }
      }
    }
  }
  
  await scanDir(COMPONENTS_DIR);
  
  // Sort by issue count (descending)
  results.sort((a, b) => b.issueCount - a.issueCount);
  
  return results;
}

/**
 * Generate summary statistics
 */
function generateSummary(results) {
  const byType = {
    hardcoded_width: 0,
    hardcoded_height: 0,
    small_text: 0,
    missing_responsive_classes: 0,
    potential_overflow: 0,
    small_touch_target: 0,
  };
  
  const bySeverity = {
    high: 0,
    medium: 0,
    low: 0,
  };
  
  let totalIssues = 0;
  
  for (const result of results) {
    for (const issue of result.issues) {
      byType[issue.type]++;
      bySeverity[issue.severity]++;
      totalIssues++;
    }
  }
  
  return {
    totalFiles: results.length,
    totalIssues,
    byType,
    bySeverity,
  };
}

/**
 * Generate story suggestions for high-severity issues
 */
function generateStorySuggestions(results) {
  const suggestions = [];
  
  // Group by component
  for (const result of results) {
    const highSeverityIssues = result.issues.filter(i => i.severity === 'high');
    
    if (highSeverityIssues.length > 0) {
      suggestions.push({
        component: result.name,
        path: result.path,
        issueCount: highSeverityIssues.length,
        issues: highSeverityIssues.map(i => i.type),
        suggestedStory: `Fix responsive issues in ${result.name}`,
        description: `Address ${highSeverityIssues.length} high-severity responsive design issues in ${result.name}`,
      });
    }
  }
  
  return suggestions;
}

/**
 * Main function
 */
async function main() {
  console.log('Scanning for responsive design issues...');
  
  const results = await scanComponents();
  const summary = generateSummary(results);
  const suggestions = generateStorySuggestions(results);
  
  const report = {
    generated: new Date().toISOString(),
    summary,
    components: results,
    storySuggestions: suggestions,
  };
  
  // Write to file
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(report, null, 2));
  
  console.log(`\n✓ Scanned ${results.length} components with issues`);
  console.log(`✓ Output written to ${OUTPUT_FILE}`);
  console.log(`\nSummary:`);
  console.log(`  - Total issues: ${summary.totalIssues}`);
  console.log(`  - High severity: ${summary.bySeverity.high}`);
  console.log(`  - Medium severity: ${summary.bySeverity.medium}`);
  console.log(`\nBy type:`);
  console.log(`  - Hardcoded widths: ${summary.byType.hardcoded_width}`);
  console.log(`  - Hardcoded heights: ${summary.byType.hardcoded_height}`);
  console.log(`  - Small text: ${summary.byType.small_text}`);
  console.log(`  - Missing responsive classes: ${summary.byType.missing_responsive_classes}`);
  console.log(`  - Potential overflow: ${summary.byType.potential_overflow}`);
  console.log(`  - Small touch targets: ${summary.byType.small_touch_target}`);
  
  if (suggestions.length > 0) {
    console.log(`\n📝 Generated ${suggestions.length} story suggestions for high-severity issues`);
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
