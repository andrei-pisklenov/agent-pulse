# Bug Verification: Limit bars empty when `/usage` labels carry a badge

- **Slug**: limits-label-badge
- **Tested**: 2026-12-22
- **Assessment**: ./assessment.md
- **Fix**: ./fix.md
- **Result**: verified

## Summary

The bug no longer reproduces: with Claude Code 2.1.354 and the promotion running, both main bars are read. No
regressions found.

## Checks Performed

| Check | Command / Action | Result | Notes |
|-------|------------------|--------|-------|
| Reproduction (post-fix) | `yarn snapshot --limits`, clean environment | pass | Session and week read, `error: null` |
| New / updated tests | `yarn test` | pass | The badge and per-model-only tests fail on the old parser |
| Older screens | Captures from 2.1.353 and 2.1.341 | pass | Same numbers as before |
| Regression suite | `yarn test` | pass | 83 tests |
| Lint / type-check | `yarn lint`, `yarn typecheck` | pass | One line-length warning |
| Installed app | `yarn install-app`, relaunch, time the first check | pass | Ended after 6.4 seconds, not at the 30-second timeout |
| Bars in the app's window | Screenshot | not-run | No access to the app's window |

## Residual Risks

- A badge worded differently would hide the bars again. The check would then report an error and keep the last good
  numbers.

## Recommendation

Close the bug.
