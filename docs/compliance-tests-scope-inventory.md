# Compliance tests scope inventory (consolidated)

Consolidated inventory of scope-related identifiers across the four per-file compliance-tests inventories:

- `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts`
- `apps/admin/src/compliance-tests/complianceBadge.test.tsx`
- `apps/admin/src/compliance-tests/complianceStates.test.tsx`
- `apps/admin/src/compliance-tests/complianceResponsive.test.tsx`

Each hit below is listed with its file path, line number, surrounding context, identifier, and label (**story scope** or **OAuth scope**). The grep covered case-insensitive `scope`, `oauth`, `profile`/`activeProfile` identifiers in those four files.

## Consolidated inventory

| # | File | Line | Context | Identifier | Label |
|---|------|------|---------|------------|-------|
| 1 | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 5 | `import ScopeAllocationProposals from '../components/ScopeAllocationProposals';` | `ScopeAllocationProposals` | story scope |
| 2 | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 207 | `render(<ScopeAllocationProposals isAdmin onApplied={vi.fn()} />);` | `ScopeAllocationProposals` | story scope |
| 3 | `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 230 | `render(<FocusManagement profiles={[{ name: 'admin' }]} activeProfile="admin" />);` | `profiles`, `activeProfile` | story scope |

Per-file counts:

| File | Hits | OAuth scope | Story scope |
|------|------|-------------|-------------|
| `apps/admin/src/compliance-tests/complianceReuseGaps.test.ts` | 0 | 0 | 0 |
| `apps/admin/src/compliance-tests/complianceBadge.test.tsx` | 0 | 0 | 0 |
| `apps/admin/src/compliance-tests/complianceStates.test.tsx` | 0 | 0 | 0 |
| `apps/admin/src/compliance-tests/complianceResponsive.test.tsx` | 3 | 0 | 3 |

## Scope boundary

**OAuth scope references outside compliance-tests are out of scope for this inventory.** For example, authentication/OAuth scope configuration and references in `apps/admin/src/auth/cognito.ts` (such as `oauth.scopes: ['openid', 'email', 'profile']` and the `email` scope comment) are excluded. This inventory covers only the four compliance-tests files listed above.

## Summary

- **Total hits:** 3
- **Story scope:** 3
- **OAuth scope:** 0
- **Compliance-tests source files modified:** none (this is a documentation-only inventory)
