# Compliance Tests Findings Log

This log records violations discovered by the compliance test suite. Each entry is tagged with the relevant UI standard and marked as a follow-up item.

## Format

Each finding includes:

- **Test name**: The compliance test that detected the violation
- **Offending file**: The source file with the violation
- **Violation summary**: One-line description of the issue
- **Standard tag**: The UI standard breached (e.g., shared ui/* barrel reuse, WCAG AA, 44px touch targets)
- **Status**: Follow-up (not yet fixed) or Fixed

---

## complianceReuseGaps and complianceReuse Violations

**Test run date:** 2026-12-30 20:20 HKT

**Test command:** `npx vitest run src/compliance-tests/complianceReuseGaps.test.ts src/compliance-tests/complianceReuse.test.ts`

**Result:** 13 passed, 1 skipped (14 total) — **no violations found**

Both complianceReuseGaps and complianceReuse test suites passed with no failures. All source files comply with the shared ui/* barrel reuse standard. No follow-up items to record.

---

## Summary

| Test Suite        | Violations | Status     |
| ----------------- | ---------- | ---------- |
| complianceReuseGaps | 0        | ✅ Clean   |
| complianceReuse     | 0        | ✅ Clean   |

**Total follow-up items:** 0
