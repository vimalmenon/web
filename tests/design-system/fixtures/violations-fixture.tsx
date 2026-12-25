// Fixture for design-system-lint --selfcheck: every rule must trip on this file.
export function DesignSystemViolationsFixture() {
  return (
    <div className="rounded-card border border-border bg-surface p-4 text-red-500 bg-blue-200/20">
      <button type="button">Raw button</button>
      <select>
        <option value="a">A</option>
      </select>
      <p className="text-[13px] leading-[1.7] tracking-[0.02em] gap-[11px] p-[7px]">
        Arbitrary spacing and typography
      </p>
      <div className="rounded-[7px] shadow-[0_2px_4px_rgba(0,0,0,0.1)] transition-all duration-[250ms]">
        Arbitrary radius, shadow, transition
      </div>
      <div style={{ color: '#ff0000', background: 'rgb(255, 0, 0)' }}>Hardcoded colors</div>
      <span className="text-5xl">Off-scale typography</span>
    </div>
  );
}
