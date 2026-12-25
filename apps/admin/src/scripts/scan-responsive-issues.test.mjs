import { describe, it, expect } from 'vitest';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SCANNER_PATH = path.join(__dirname, '../../scripts/scan-responsive-issues.mjs');
const OUTPUT_FILE = path.join(__dirname, '../../docs/responsive-issues.json');

describe('Responsive Design Issue Detector', () => {
  it('should run without errors', () => {
    expect(() => {
      execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    }).not.toThrow();
  });

  it('should generate valid JSON output', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = await fs.readFile(OUTPUT_FILE, 'utf-8');
    const parsed = JSON.parse(output);
    
    expect(parsed).toHaveProperty('generated');
    expect(parsed).toHaveProperty('summary');
    expect(parsed).toHaveProperty('components');
    expect(parsed).toHaveProperty('storySuggestions');
    
    expect(parsed.summary).toHaveProperty('totalFiles');
    expect(parsed.summary).toHaveProperty('totalIssues');
    expect(parsed.summary).toHaveProperty('byType');
    expect(parsed.summary).toHaveProperty('bySeverity');
  });

  it('should detect issues in real components', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    
    // Should find issues in the codebase
    expect(output.summary.totalIssues).toBeGreaterThan(0);
    expect(output.components.length).toBeGreaterThan(0);
  });

  it('should categorize issues by type', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    
    expect(output.summary.byType).toHaveProperty('hardcoded_width');
    expect(output.summary.byType).toHaveProperty('hardcoded_height');
    expect(output.summary.byType).toHaveProperty('small_text');
    expect(output.summary.byType).toHaveProperty('missing_responsive_classes');
    expect(output.summary.byType).toHaveProperty('potential_overflow');
    expect(output.summary.byType).toHaveProperty('small_touch_target');
  });

  it('should categorize issues by severity', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    
    expect(output.summary.bySeverity).toHaveProperty('high');
    expect(output.summary.bySeverity).toHaveProperty('medium');
    expect(output.summary.bySeverity).toHaveProperty('low');
  });

  it('should generate story suggestions for high-severity issues', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    
    // If there are high-severity issues, there should be story suggestions
    if (output.summary.bySeverity.high > 0) {
      expect(output.storySuggestions.length).toBeGreaterThan(0);
      
      const suggestion = output.storySuggestions[0];
      expect(suggestion).toHaveProperty('component');
      expect(suggestion).toHaveProperty('path');
      expect(suggestion).toHaveProperty('issueCount');
      expect(suggestion).toHaveProperty('suggestedStory');
      expect(suggestion).toHaveProperty('description');
    }
  });

  it('should include issue details in components', async () => {
    execSync(`node ${SCANNER_PATH}`, { stdio: 'pipe' });
    
    const output = JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8'));
    
    if (output.components.length > 0) {
      const component = output.components[0];
      expect(component).toHaveProperty('name');
      expect(component).toHaveProperty('path');
      expect(component).toHaveProperty('lines');
      expect(component).toHaveProperty('issues');
      expect(component).toHaveProperty('issueCount');
      
      if (component.issues.length > 0) {
        const issue = component.issues[0];
        expect(issue).toHaveProperty('type');
        expect(issue).toHaveProperty('value');
        expect(issue).toHaveProperty('severity');
        expect(issue).toHaveProperty('message');
        expect(issue).toHaveProperty('suggestion');
      }
    }
  });
});
