---
name: pre-commit-checklist
description: Comprehensive checklist of checks to run before committing changes to ensure code quality and CI success
---

# Pre-Commit Checklist

Before committing any changes, ensure all the following checks pass:

## 1. Linting
```bash
npm run lint
```
- Fix all ESLint errors and warnings
- Ensure no unused imports or variables
- Check for consistent code style

## 2. Type Checking
```bash
npm run tsc -w @repo/admin
```
- No TypeScript errors
- All types are properly defined
- No implicit any types

## 3. Tests
```bash
npm run test -w @repo/admin
```
- All existing tests pass
- New features have corresponding tests
- No test regressions

## 4. Build Verification
```bash
npm run build:admin
```
- Production build succeeds
- No build warnings or errors
- Bundle size is reasonable

## 5. Code Formatting
```bash
npx prettier --check .
```
- All files are properly formatted
- Run `npx prettier --write .` to auto-fix if needed

## 6. Route Inventory (if routes changed)
```bash
node scripts/route-inventory-check.mjs
```
- All routes are properly classified
- No stale entries in route-inventory.json

## Quick Validation Script

Run all checks at once:
```bash
npm run lint && npm run tsc -w @repo/admin && npm run test -w @repo/admin && npm run build:admin
```

## Common Issues to Check

### Before Committing:
- [ ] No console.log statements left in code
- [ ] No TODO comments without corresponding issues
- [ ] No commented-out code blocks
- [ ] All new dependencies are added to package.json
- [ ] No hardcoded secrets or credentials
- [ ] File paths use correct separators (forward slashes in imports)

### For Route Changes:
- [ ] Update route-inventory.json if adding/removing routes
- [ ] Update navigation constants if routes changed
- [ ] Verify breadcrumb configuration
- [ ] Check that all route references use ROUTES constants

### For Component Changes:
- [ ] Component is properly exported
- [ ] Props are typed correctly
- [ ] Component follows naming conventions
- [ ] Storybook stories updated if applicable

### For Test Changes:
- [ ] Test file follows naming convention (*.test.ts/tsx)
- [ ] Test descriptions are clear and descriptive
- [ ] Mock data is properly isolated
- [ ] No test interdependencies

## CI Pipeline Checks

The CI pipeline will run these checks automatically:
- Lint changed files
- Type-check admin workspace
- Run admin tests
- Route inventory validation
- Build verification
- Visual regression tests (if applicable)

**Note**: Fix all CI failures before requesting review.

## Troubleshooting

### Linting Issues
- Run `npm run lint -- --fix` to auto-fix common issues
- Check `.eslintrc.js` for project-specific rules

### TypeScript Issues
- Ensure all imports are correct
- Check tsconfig.json for proper configuration
- Verify type definitions are installed

### Test Failures
- Run tests in isolation: `npm run test -- --run`
- Check for missing mocks or setup
- Verify test environment configuration

### Build Issues
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check for missing dependencies
- Verify environment variables are set
