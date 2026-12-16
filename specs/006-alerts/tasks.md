---

description: "Delivered tasks for alerts"
---

# Tasks: Alerts

**Input**: Design documents from `/specs/006-alerts/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Included; constitution V requires tests for the alert decisions.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Add `notifyWaiting`, `sound`, `notifyAfterMinutes`, `quietHours`, `limitWarnPercent` and `warnRunOut` with their defaults to src/shared/types.ts
- [x] T002 [P] Load `quietHours` with defaults and the `warned` list in src/main/settings.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Implement `playSound` (afplay, gated by sound and quiet hours), `notify` and `notifyText` in src/main/index.ts
- [x] T004 Track the previous status per session in `onSnapshot` in src/main/index.ts

**Checkpoint**: The main process can play sounds and show notifications on snapshot changes.

---

## Phase 3: User Story 1 - Know when a session needs me (Priority: P1) 🎯 MVP

**Goal**: Ping and notification when a session starts waiting.

**Independent Test**: A session asks a question; a notification with the question appears and Ping plays.

- [x] T005 [US1] Implement `waitKey` and `needsYou` in src/main/alerts.ts
- [x] T006 [US1] Build the wait notification (title, project, pending question or "Needs input") that opens the session on click in src/main/index.ts
- [x] T007 [US1] Mark waits already open at launch as handled and forget waits that ended in src/main/index.ts
- [x] T008 [US1] Add "Notify when a session needs input" to the Alerts group in src/renderer/src/settings/GeneralPage.tsx

---

## Phase 4: User Story 2 - Hear when a session finishes (Priority: P2)

**Goal**: Glass on running → finished, never together with a new wait.

**Independent Test**: A turn ends while the person is elsewhere; Glass plays.

- [x] T009 [US2] Play Glass on busy → finished unless a new wait starts in the same snapshot in src/main/index.ts
- [x] T010 [US2] Add "Play a sound when a session finishes or waits" in src/renderer/src/settings/GeneralPage.tsx

---

## Phase 5: User Story 3 - Don't interrupt me for quick answers or at night (Priority: P2)

**Goal**: Hold-back delay and quiet hours.

**Independent Test**: With a 1-minute delay a quick answer raises no alert; quiet hours silence everything.

- [x] T011 [US3] Implement `isQuiet` (ranges past midnight) and `dueWaits` (due list and next due time) in src/main/alerts.ts
- [x] T012 [P] [US3] Test quiet-hour ranges and due waits with snooze and already-alerted waits in test/alerts.test.ts
- [x] T013 [US3] Implement `checkWaits` with the next-due timer and dropping waits due in quiet hours in src/main/index.ts
- [x] T014 [US3] Add "Alert once it has waited" and the quiet-hours times and switch in src/renderer/src/settings/GeneralPage.tsx

---

## Phase 6: User Story 4 - Warn me before a limit stops me (Priority: P2)

**Goal**: One notification per limit window for a high or run-out limit.

**Independent Test**: A limit at 92 % with a 90 % threshold warns once, also across restarts.

- [x] T015 [US4] Implement `limitWarnings` (named windows per provider, threshold first, run-out from 30 %) in src/main/alerts.ts
- [x] T016 [P] [US4] Test once-per-window threshold warnings and run-out warnings with the switch on and off in test/alerts.test.ts
- [x] T017 [US4] Implement `checkLimits` (held back in quiet hours, opens Settings › Usage on click, stores the newest 60 keys) in src/main/index.ts
- [x] T018 [US4] Add the "Limit warnings" group (80 %, 90 %, 95 %, Never; run-out switch) in src/renderer/src/settings/UsagePage.tsx

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T019 Re-check waits when the delay changes and limits when the threshold or run-out switch changes in `applySettings` in src/main/index.ts
- [x] T020 [P] Document alerts, the hold-back delay, quiet hours and limit warnings in README.md
- [x] T021 Run `yarn lint`, `yarn typecheck` and `yarn test`

---

## Dependencies & Execution Order

- Setup → Foundational → US1 → US2 and US3 (independent) → US4 → Polish.
- US4 needs limits and the pace forecast from specs/004-plan-limits and Codex windows from specs/008-codex.

## Notes

- Snooze and the pending question are tracked in specs/001-session-tracking; the Notifications permission test in specs/009-settings-and-setup.
