# COM-1212: explicit complianceBadge.test.tsx vitest run

Command (invoked from `web/apps/admin`, explicit file path, no directory glob):

```sh
cd web/apps/admin
npx vitest run src/compliance-tests/complianceBadge.test.tsx --reporter=verbose
```

## Captured output

```
 Test Files  1 passed (1)
      Tests  20 passed (20)
   Start at  10:57:27
   Duration  5.60s (import 80%, environment 11%, tests 7%, transform 2%)
```

The verbose reporter printed all 20 passing cases prefixed with
`✓ src/compliance-tests/complianceBadge.test.tsx > ...`.

Test Files summary: **1 passed (1)** for `src/compliance-tests/complianceBadge.test.tsx`.

## Acceptance criteria

✅ npx vitest run is invoked from web/apps/admin with the explicit path src/compliance-tests/complianceBadge.test.tsx
✅ No directory glob is used in the invocation
✅ Test Files summary lists complianceBadge.test.tsx as passed
