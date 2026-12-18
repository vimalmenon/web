import { describe, expect, it } from 'vitest';
import {
  formatUiQualityGateCompliance,
  formatUiQualityGateComplianceLine,
  formatUiQualityGateFinding,
  formatUiQualityGateFindingLine,
  UI_QUALITY_GATE_COMPLIANCE_MARKER,
  UI_QUALITY_GATE_COMPLIANT_DETAIL,
  UI_QUALITY_GATE_FINDING_MARKER,
  UI_QUALITY_GATE_RULES,
} from './uiQualityGateTodo';

describe('formatUiQualityGateFinding', () => {
  it('formats a single-line finding TODO with a distinct marker', () => {
    const line = formatUiQualityGateFinding(
      'StoryRow.tsx',
      UI_QUALITY_GATE_RULES.touchTarget,
      'button height is 32px'
    );

    expect(line).toBe(
      '// TODO(ui-quality-gate, touch-target-44): StoryRow.tsx - button height is 32px'
    );
    expect(line.startsWith('// TODO(')).toBe(true);
    expect(line).toContain('StoryRow.tsx');
    expect(line).toContain(UI_QUALITY_GATE_RULES.touchTarget);
    expect(line).toContain(UI_QUALITY_GATE_FINDING_MARKER);
    expect(line).not.toContain(UI_QUALITY_GATE_COMPLIANCE_MARKER);
    expect(line).not.toContain('\n');
  });

  it('formats an object input', () => {
    expect(
      formatUiQualityGateFinding({
        component: 'PONav.tsx',
        ruleId: UI_QUALITY_GATE_RULES.ariaLabel,
        detail: 'icon-only toggle missing aria-label',
      })
    ).toBe('// TODO(ui-quality-gate, aria-label): PONav.tsx - icon-only toggle missing aria-label');
  });

  it('trims the path and rule and collapses whitespace in the detail', () => {
    const line = formatUiQualityGateFinding(
      '  src/ui/Story Row.tsx  ',
      '  mobile-first-375  ',
      '  width\n fixed\t\tpx  '
    );
    expect(line).toBe(
      '// TODO(ui-quality-gate, mobile-first-375): src/ui/Story Row.tsx - width fixed px'
    );
    expect(line).not.toContain('\n');
  });

  it('exposes the same formatter through its alias and accepts custom rules', () => {
    const finding = { component: 'Card.tsx', ruleId: 'custom-rule', detail: 'missing label' };
    const line = formatUiQualityGateFinding(finding);

    expect(line).toBe('// TODO(ui-quality-gate, custom-rule): Card.tsx - missing label');
    expect(formatUiQualityGateFindingLine(finding)).toBe(line);
    expect(formatUiQualityGateFindingLine('Card.tsx', 'custom-rule', 'missing label')).toBe(line);
  });

  it.each([
    ['component', 'component name'],
    ['ruleId', 'rule id'],
    ['detail', 'detail'],
  ] as const)('rejects empty or whitespace-only %s in both forms', (field, label) => {
    for (const value of ['', ' \t\n ']) {
      const finding = {
        component: 'Card.tsx',
        ruleId: UI_QUALITY_GATE_RULES.semanticHtml,
        detail: 'missing landmark',
        [field]: value,
      };
      const error = `UI quality gate finding requires a non-empty ${label}`;
      expect(() => formatUiQualityGateFinding(finding)).toThrow(error);
      expect(() =>
        formatUiQualityGateFinding(finding.component, finding.ruleId, finding.detail)
      ).toThrow(error);
    }
  });

  it('rejects line breaks inside a component name or rule ID', () => {
    expect(() =>
      formatUiQualityGateFinding('Card\nRow.tsx', 'custom-rule', 'missing label')
    ).toThrow(/single-line component name/);
    expect(() => formatUiQualityGateFinding('Card.tsx', 'custom\rrule', 'missing label')).toThrow(
      /single-line rule id/
    );
  });

  it.each(Object.values(UI_QUALITY_GATE_RULES))('formats a finding for %s', (ruleId) => {
    const line = formatUiQualityGateFinding('Card.tsx', ruleId, 'needs review');
    expect(line).toContain(`${UI_QUALITY_GATE_FINDING_MARKER} ${ruleId}): Card.tsx`);
  });
});

describe('formatUiQualityGateCompliance', () => {
  it('formats a single-line compliance TODO without the finding marker', () => {
    const line = formatUiQualityGateCompliance('Card.tsx');

    expect(line).toBe(
      '// TODO(ui-quality-gate-compliant): Card.tsx - no UI quality gate violations'
    );
    expect(line).toContain(UI_QUALITY_GATE_COMPLIANCE_MARKER);
    expect(line).toContain('Card.tsx');
    expect(line).toContain(UI_QUALITY_GATE_COMPLIANT_DETAIL);
    expect(line).not.toContain(UI_QUALITY_GATE_FINDING_MARKER);
    expect(line).not.toContain('\n');
  });

  it('trims the component name, accepts an object, and exposes the same formatter by alias', () => {
    const line = '// TODO(ui-quality-gate-compliant): PONav.tsx - no UI quality gate violations';
    const finding = { component: 'PONav.tsx' };

    expect(formatUiQualityGateCompliance('  PONav.tsx\t')).toBe(line);
    expect(formatUiQualityGateCompliance(finding)).toBe(line);
    expect(formatUiQualityGateComplianceLine('PONav.tsx')).toBe(line);
    expect(formatUiQualityGateComplianceLine(finding)).toBe(line);
  });

  it.each(['', ' \t\n '])('rejects a blank component name (%j) in both forms', (component) => {
    const error = 'UI quality gate compliance requires a non-empty component name';
    expect(() => formatUiQualityGateCompliance(component)).toThrow(error);
    expect(() => formatUiQualityGateCompliance({ component })).toThrow(error);
  });

  it('rejects component names that would break the line or introduce a finding marker', () => {
    expect(() => formatUiQualityGateCompliance('Card\nRow.tsx')).toThrow(
      /single-line component name/
    );
    expect(() => formatUiQualityGateCompliance(UI_QUALITY_GATE_FINDING_MARKER)).toThrow(
      /must not contain the finding marker/
    );
  });
});
