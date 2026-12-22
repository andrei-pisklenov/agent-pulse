# Bug Assessment: Limit bars empty when `/usage` labels carry a badge

- **Slug**: limits-label-badge
- **Created**: 2026-12-22
- **Source**: pasted text
- **Verdict**: valid
- **Severity**: high

## Report (verbatim or summarized)

Agent Pulse shows no session usage for Claude since Claude Code 2.1.354.

## Symptom

The 5-hour and weekly Claude bars are empty and no error is shown. They should show the numbers `/usage` shows.

## Reproduction

1. Have Claude Code 2.1.354 signed in to a plan while the holiday promotion runs (until Jan 3).
2. Run `yarn snapshot --limits` with a clean environment.
3. After the full 30 seconds it prints `session: null`, `week: null`, one `weekModels` entry and `error: null`.

The screen reads:

    Current session · 2x                  ┃ 11% used  Resets 10:10pm (Europe/Berlin) · 1h 2m of 5h
    Current week (all models) · Up to 2x  ┃ 21% used  Resets Dec 27 at 7am (Europe/Berlin) · day 3 of 7
    Current week (Fable)                  ┃ 0% used   Resets Dec 27 at 7am (Europe/Berlin)

2.1.353 and 2.1.341, run at the same moment on the same account, print no badge and parse correctly.

## Suspected Code Paths

- `src/core/usageScreen.ts` `BAR`: allows no letters or digits between the label and the percentage.
- `src/core/usageScreen.ts` `parseUsageScreen()`: a per-model bar alone counts as a successful read.
- `src/core/usageProbe.ts` `finishOrFail()`: passes that result on without an error, after the full timeout.
- `src/core/collector.ts` `setLimits()`: without an error, the empty result replaces the last good numbers.

## Root Cause Hypothesis

Confidence: high. The badge ("· 2x", "· Up to 2x") sits between label and percentage, so `BAR` skips both main bars.
The Fable bar has no badge and still parses, which hides the failure: no error, and the last good numbers are lost
(against FR-009). Each check also runs for 30 seconds instead of ending once the bars appear.

## Proposed Remediation

**Preferred**: let `BAR` accept an optional "· Nx" or "· Up to Nx" badge after the label, and nothing wider. Make
`parseUsageScreen` return null when neither main bar was read, so the probe reports its error and the last good
numbers stay. One main bar alone remains a valid partial result.

**Alternatives**:
- Accept any text after the label: survives more changes, but can take a number from unrelated text.

**Files likely to change**:
- `src/core/usageScreen.ts`
- `test/usageScreen.test.ts`
- `specs/004-plan-limits/spec.md`, `specs/004-plan-limits/research.md`

**Tests to add or update**:
- Bars with the 2.1.354 badges.
- Other text after the label is still refused, also after a "·".
- A screen with only a per-model bar gives null; one with only one main bar gives a partial result.

## Risks & Considerations

- A badge with different wording would hide the bars again, but now with an error and the last good numbers kept.
- No added background cost: checks end early again.

## Open Questions

None.
