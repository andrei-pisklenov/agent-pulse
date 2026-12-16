---

description: "Delivered tasks for Claude plan limits"
---

# Tasks: Claude Plan Limits

**Input**: Design documents from `/specs/004-plan-limits/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Included; constitution V requires tests for parsing, scheduling and forecasting logic.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define `LimitWindow` and `Limits` (session, week, weekModels, fetchedAt, error, signedOut) in src/core/types.ts
- [x] T002 [P] Add `limitsCheckMinutes` and `features.paceForecast` with defaults 0 and true to src/shared/types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Implement `cleanTerminalText`, `renderScreen`, `parseResetTime` and `parseUsageScreen` in src/core/usageScreen.ts
- [x] T004 [P] Cover bars, redraws, per-model bars, reset times and the 2.1.341 elapsed marker in test/usageScreen.test.ts
- [x] T005 Implement `findClaudeBinary` and `probeUsage` (pty via `script`, 160×60, no MCP, hooks off, `AGENT_PULSE_PROBE=1`, 30 s timeout, process-group kill) in src/core/usageProbe.ts
- [x] T006 Hide sessions in the probe folder and keep the last good limits on failure in src/core/collector.ts

**Checkpoint**: A probe can be run from `yarn snapshot --limits` (scripts/snapshot.ts).

---

## Phase 3: User Story 1 - See my plan limits at a glance (Priority: P1) 🎯 MVP

**Goal**: Session and weekly bars with reset times in the pill, panel and strip.

**Independent Test**: Start the app signed in; bars match `/usage` within a minute.

- [x] T007 [US1] Answer the folder trust prompt by its `❯` marker (`TRUST_PROMPT`, `trustPromptSelection`) in src/core/usageScreen.ts and src/core/usageProbe.ts
- [x] T008 [P] [US1] Test the trust prompt in 2.1.308, 2.1.317 and older numbered wording in test/usageScreen.test.ts
- [x] T009 [US1] Implement `formatReset` in src/core/forecast.ts and `limitLevel` in src/renderer/src/format.ts
- [x] T010 [US1] Render `LimitBars` and `LimitGrid` in src/renderer/src/parts.tsx and place them in src/renderer/src/VerticalPanel.tsx and src/renderer/src/Strip.tsx
- [x] T011 [US1] Build the Claude 5h/7d gauges in `usageGauges` in src/shared/usageDisplay.ts and draw them in src/renderer/src/Pill.tsx

**Checkpoint**: Limits visible everywhere with a fixed refresh.

---

## Phase 4: User Story 2 - Fresh numbers without a heavy background cost (Priority: P1)

**Goal**: Adaptive checks that follow activity and re-read after a reset.

**Independent Test**: Idle probes at most every 20 minutes; working sessions bring checks down to every minute.

- [x] T012 [US2] Implement `ProbeTrack`, `AUTO_STEPS_MS`, `probeDue` and `probed` in src/core/probePlan.ts
- [x] T013 [P] [US2] Test fixed and automatic schedules, start step, quiet-spell catch-up and reset re-reads in test/probePlan.test.ts
- [x] T014 [US2] Run the 15 s due tick, mark Claude active only for working sessions, and queue forced refreshes in src/main/worker.ts

**Checkpoint**: Schedule follows activity.

---

## Phase 5: User Story 3 - Know when I'm on pace to run out (Priority: P2)

**Goal**: Pace forecast under the bars.

**Independent Test**: 40 % one hour into a 5-hour window shows "runs out" 1.5 hours from now.

- [x] T015 [US3] Implement `forecastLimit` with `SESSION_WINDOW_MS` and `WEEK_WINDOW_MS` in src/core/forecast.ts
- [x] T016 [P] [US3] Test run-out, safe pace and the 1 % minimum in test/forecast.test.ts
- [x] T017 [US3] Show "runs out …" / "~N% at reset" with the safe-pace tooltip and the strip's ⚠ in src/renderer/src/parts.tsx

---

## Phase 6: User Story 4 - Recover when Claude Code is signed out (Priority: P2)

**Goal**: Name the sign-out and offer a one-click sign-in.

**Independent Test**: Sign out, check, sign in from the button; bars return on their own.

- [x] T018 [US4] Detect the no-plan screen (`showsNoPlanUsage`, "Total cost:" and "Estimated cost:") in src/core/usageScreen.ts and ask `claude auth status` in src/core/usageProbe.ts
- [x] T019 [P] [US4] Test the 2.1.319 signed-out screen and the 2.1.341 cost label in test/usageScreen.test.ts
- [x] T020 [US4] Open Terminal on `claude auth login` through a `.command` file and watch the marker in src/main/signIn.ts, wired to IPC and the menu in src/main/index.ts
- [x] T021 [US4] Show the signed-out view and Sign in button in src/renderer/src/parts.tsx and src/renderer/src/settings/UsagePage.tsx

---

## Phase 7: User Story 5 - Choose how often limits are checked (Priority: P3)

**Goal**: A fixed interval as an option, and "Last checked".

**Independent Test**: Pick "Every 15 minutes"; the hint shows the last check time.

- [x] T022 [US5] Add the Check limits select, "Last checked" hint, Check now button and pace-forecast switch in src/renderer/src/settings/UsagePage.tsx
- [x] T023 [US5] Migrate `limitsRefreshMinutes` (old 5-minute default → automatic) and validate `limitsCheckMinutes` in src/main/settings.ts

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T024 [P] Test the one-gauge-per-provider and providers-off cases of `usageGauges` in test/usageDisplay.test.ts
- [x] T025 [P] Document the probe (folder, flags, `AGENT_PULSE_PROBE`, schedule, binary search order) in README.md
- [x] T026 Run `yarn lint`, `yarn typecheck` and `yarn test`

---

## Dependencies & Execution Order

- Setup → Foundational → US1 → US2, US3, US4 (independent of each other) → US5 → Polish.
- US3 needs reset times from T003; US4 needs the probe from T005; US5 needs the schedule from T012.

## Notes

- Codex limits and the provider switches are tracked in specs/008-codex; limit warnings in specs/006-alerts; the menu's limit lines in specs/003-menu-bar-icon.
