# Bug Fix: Limit bars empty when `/usage` labels carry a badge

- **Slug**: limits-label-badge
- **Fixed**: 2026-12-22
- **Assessment**: ./assessment.md
- **Status**: applied

## Summary

The `/usage` parser accepts a promotion badge after a bar's label. A screen with only per-model bars no longer counts
as a successful read, so an unreadable screen gives an error and keeps the last good numbers.

## Changes

| File | Change | Notes |
|------|--------|-------|
| `src/core/usageScreen.ts` | modified | Optional "· Nx" / "· Up to Nx" in `BAR`; null when both main bars are missing |
| `test/usageScreen.test.ts` | added tests | See below |
| `specs/004-plan-limits/spec.md` | modified | Edge cases and fragile sources |
| `specs/004-plan-limits/research.md` | modified | Decision 9 |

## Tests Added or Updated

- `reads bars whose labels carry the promotion badge of 2.1.354`
- `does not count per-model bars alone as a successful read`
- `keeps one main bar when the other is missing`
- `does not take a number from text after the label`: now also after a "·"

## Local Verification

- `yarn lint` → no errors, one line-length warning on the `BAR` pattern
- `yarn typecheck` → pass
- `yarn test` → 83 passed
- Probe against the real CLI 2.1.354 → both bars read in 2 seconds, no error

## Deviations from Assessment

None.

## Follow-ups

None.
