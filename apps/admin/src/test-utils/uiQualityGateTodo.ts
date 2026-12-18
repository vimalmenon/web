export const UI_QUALITY_GATE_FINDING_MARKER = 'TODO(ui-quality-gate,';
export const UI_QUALITY_GATE_COMPLIANCE_MARKER = 'TODO(ui-quality-gate-compliant)';
export const UI_QUALITY_GATE_COMPLIANT_DETAIL = 'no UI quality gate violations';

export const UI_QUALITY_GATE_RULES = {
  mobileFirst: 'mobile-first-375',
  noHorizontalScroll: 'no-horizontal-scroll',
  responsiveGrid: 'responsive-grid',
  touchTarget: 'touch-target-44',
  semanticHtml: 'semantic-html',
  ariaLabel: 'aria-label',
  colorContrast: 'color-contrast-aa',
  visibleFocus: 'visible-focus',
  sharedUiReuse: 'shared-ui-reuse',
} as const;

export type UiQualityGateRuleId =
  (typeof UI_QUALITY_GATE_RULES)[keyof typeof UI_QUALITY_GATE_RULES];

export interface UiQualityGateFinding {
  component: string;
  ruleId: string;
  detail: string;
}

function requireSingleLine(value: string, field: string, kind: 'finding' | 'compliance'): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`UI quality gate ${kind} requires a non-empty ${field}`);
  if (/[\r\n\u2028\u2029]/.test(trimmed)) {
    throw new Error(`UI quality gate ${kind} requires a single-line ${field}`);
  }
  return trimmed;
}

export function formatUiQualityGateFinding(
  componentName: string,
  ruleId: string,
  detail: string
): string;
export function formatUiQualityGateFinding(finding: UiQualityGateFinding): string;
export function formatUiQualityGateFinding(
  input: string | UiQualityGateFinding,
  ruleId = '',
  detail = ''
): string {
  const finding = typeof input === 'string' ? { component: input, ruleId, detail } : input;
  const component = requireSingleLine(finding.component, 'component name', 'finding');
  const rule = requireSingleLine(finding.ruleId, 'rule id', 'finding');
  const message = requireSingleLine(finding.detail.replace(/\s+/g, ' '), 'detail', 'finding');
  return `// ${UI_QUALITY_GATE_FINDING_MARKER} ${rule}): ${component} - ${message}`;
}

export function formatUiQualityGateCompliance(componentName: string): string;
export function formatUiQualityGateCompliance(finding: { component: string }): string;
export function formatUiQualityGateCompliance(input: string | { component: string }): string {
  const component = requireSingleLine(
    typeof input === 'string' ? input : input.component,
    'component name',
    'compliance'
  );
  if (component.includes(UI_QUALITY_GATE_FINDING_MARKER)) {
    throw new Error(
      'UI quality gate compliance component name must not contain the finding marker'
    );
  }
  return `// ${UI_QUALITY_GATE_COMPLIANCE_MARKER}: ${component} - ${UI_QUALITY_GATE_COMPLIANT_DETAIL}`;
}

export {
  formatUiQualityGateCompliance as formatUiQualityGateComplianceLine,
  formatUiQualityGateFinding as formatUiQualityGateFindingLine,
};
