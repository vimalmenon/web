#!/usr/bin/env node

/**
 * Component Inventory Scanner
 * Scans React components in apps/admin/src/components/ and generates a JSON inventory
 * with classification, dependencies, and complexity metrics.
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const COMPONENTS_DIR = path.join(__dirname, '../apps/admin/src/components');
const OUTPUT_FILE = path.join(__dirname, '../docs/component-inventory.json');

// Known primitive components (simple, reusable UI elements)
const PRIMITIVE_COMPONENTS = new Set([
  'Button',
  'Input',
  'Badge',
  'Card',
  'Select',
  'Checkbox',
  'Radio',
  'Switch',
  'Textarea',
  'Label',
  'Dialog',
  'DropdownMenu',
  'Popover',
  'Tooltip',
  'Avatar',
  'Icon',
  'Separator',
  'Skeleton',
  'Spinner',
  'Alert',
  'Tabs',
  'Table',
  'Accordion',
  'Progress',
  'ScrollArea',
  'Sheet',
  'Slider',
  'Toggle',
]);

// Known composite components (compose multiple primitives)
const COMPOSITE_COMPONENTS = new Set([
  'DataTable',
  'StoryRow',
  'StoryCard',
  'StoryList',
  'PONav',
  'ProfileCard',
  'ProfileSelector',
  'ScopeEditor',
  'ScopeCard',
  'FocusCard',
  'FocusEditor',
  'OracleCard',
  'OracleEditor',
  'AgentCard',
  'AgentList',
  'TaskCard',
  'TaskList',
  'CommentList',
  'CommentCard',
  'Timeline',
  'TimelineItem',
  'ActivityFeed',
  'ActivityItem',
  'NotificationList',
  'NotificationCard',
  'SearchBar',
  'SearchResults',
  'FilterPanel',
  'FilterGroup',
  'SortControls',
  'Pagination',
  'Modal',
  'ConfirmDialog',
  'Form',
  'FormField',
  'FormGroup',
  'ErrorBoundary',
  'LoadingSpinner',
  'EmptyState',
  'ErrorState',
]);

/**
 * Extract component name from file path
 */
function getComponentName(filePath) {
  const basename = path.basename(filePath, '.tsx');
  // Remove test suffix if present
  return basename.replace(/\.test$/, '');
}

/**
 * Count lines in a file
 */
async function countLines(filePath) {
  const content = await fs.readFile(filePath, 'utf-8');
  return content.split('\n').length;
}

/**
 * Extract imports from a file
 */
async function extractImports(filePath) {
  const content = await fs.readFile(filePath, 'utf-8');
  const imports = [];
  
  // Match import statements
  const importRegex = /import\s+(?:(?:\{[^}]+\})|(?:\w+))\s+from\s+['"]([^'"]+)['"]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }
  
  return imports;
}

/**
 * Classify a component based on its name and characteristics
 */
function classifyComponent(name, lineCount, imports) {
  // Check if it's a known primitive
  if (PRIMITIVE_COMPONENTS.has(name)) {
    return 'primitive';
  }
  
  // Check if it's a known composite
  if (COMPOSITE_COMPONENTS.has(name)) {
    return 'composite';
  }
  
  // Heuristic: if it imports from ui/ and has many imports, it's likely composite
  const hasUIImports = imports.some(imp => imp.includes('/ui/') || imp.includes('../ui'));
  const importCount = imports.length;
  
  if (hasUIImports && importCount > 5) {
    return 'composite';
  }
  
  // Heuristic: if it's small (< 100 lines) and has few imports, it's likely primitive
  if (lineCount < 100 && importCount < 3) {
    return 'primitive';
  }
  
  // Default to domain-specific
  return 'domain-specific';
}

/**
 * Detect potential duplicate components
 */
function detectDuplicates(components) {
  const duplicates = [];
  const nameMap = new Map();
  
  // Group by normalized name (lowercase, remove common suffixes)
  for (const comp of components) {
    const normalizedName = comp.name
      .toLowerCase()
      .replace(/(card|list|item|row|view|panel|modal|dialog)$/i, '')
      .trim();
    
    if (!nameMap.has(normalizedName)) {
      nameMap.set(normalizedName, []);
    }
    nameMap.get(normalizedName).push(comp.name);
  }
  
  // Find groups with multiple components
  for (const [baseName, variants] of nameMap.entries()) {
    if (variants.length > 1 && baseName.length > 3) {
      duplicates.push({
        base: baseName,
        variants: variants,
      });
    }
  }
  
  return duplicates;
}

/**
 * Scan all components
 */
async function scanComponents() {
  const components = [];
  
  // Recursively find all .tsx files
  async function scanDir(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory()) {
        // Skip test directories
        if (!entry.name.includes('test') && !entry.name.includes('__')) {
          await scanDir(fullPath);
        }
      } else if (entry.isFile() && entry.name.endsWith('.tsx') && !entry.name.includes('.test.')) {
        const name = getComponentName(fullPath);
        const lines = await countLines(fullPath);
        const imports = await extractImports(fullPath);
        const type = classifyComponent(name, lines, imports);
        
        components.push({
          name,
          type,
          lines,
          imports: imports.length,
          importPaths: imports,
          complexity: lines > 200 ? 'high' : lines > 100 ? 'medium' : 'low',
          path: path.relative(COMPONENTS_DIR, fullPath),
        });
      }
    }
  }
  
  await scanDir(COMPONENTS_DIR);
  
  // Sort by name
  components.sort((a, b) => a.name.localeCompare(b.name));
  
  return components;
}

/**
 * Generate summary statistics
 */
function generateSummary(components) {
  const byType = {
    primitive: 0,
    composite: 0,
    'domain-specific': 0,
  };
  
  const byComplexity = {
    low: 0,
    medium: 0,
    high: 0,
  };
  
  let totalLines = 0;
  let totalImports = 0;
  
  for (const comp of components) {
    byType[comp.type]++;
    byComplexity[comp.complexity]++;
    totalLines += comp.lines;
    totalImports += comp.imports;
  }
  
  return {
    total: components.length,
    byType,
    byComplexity,
    avgLines: Math.round(totalLines / components.length),
    avgImports: Math.round(totalImports / components.length),
    highComplexity: components.filter(c => c.complexity === 'high'),
  };
}

/**
 * Main function
 */
async function main() {
  console.log('Scanning components...');
  
  const components = await scanComponents();
  const duplicates = detectDuplicates(components);
  const summary = generateSummary(components);
  
  const inventory = {
    generated: new Date().toISOString(),
    summary,
    components,
    duplicates,
  };
  
  // Write to file
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(inventory, null, 2));
  
  console.log(`\n✓ Scanned ${components.length} components`);
  console.log(`✓ Output written to ${OUTPUT_FILE}`);
  console.log(`\nSummary:`);
  console.log(`  - Primitive: ${summary.byType.primitive}`);
  console.log(`  - Composite: ${summary.byType.composite}`);
  console.log(`  - Domain-specific: ${summary.byType['domain-specific']}`);
  console.log(`  - High complexity (>200 lines): ${summary.byComplexity.high}`);
  
  if (duplicates.length > 0) {
    console.log(`\n⚠ Potential duplicates detected:`);
    for (const dup of duplicates) {
      console.log(`  - ${dup.base}: ${dup.variants.join(', ')}`);
    }
  }
  
  if (summary.highComplexity.length > 0) {
    console.log(`\n⚠ High complexity components:`);
    for (const comp of summary.highComplexity) {
      console.log(`  - ${comp.name}: ${comp.lines} lines`);
    }
  }
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
