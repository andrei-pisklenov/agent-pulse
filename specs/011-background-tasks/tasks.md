---
description: "Tasks for Background Tasks (delivered)"
---

# Tasks: Background Tasks

**Input**: Design documents from `/specs/011-background-tasks/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Vitest unit tests built on samples of the transcript shapes.

**Organization**: Tasks are grouped by user story. All are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1…US3)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Add the optional background count to Session in src/core/types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 Parse launches (background command, agent, workflow, timed Monitor) and ends (notifications with a status, TaskStop) from one line in src/core/backgroundTasks.ts
- [x] T003 Keep open tasks per session in BackgroundTasks in src/core/backgroundTasks.ts
- [x] T004 Feed main-transcript lines (not subagents) to BackgroundTasks and expose backgroundTasks() and refresh() in src/core/transcripts.ts

**Checkpoint**: Open tasks per session are known after the first scan.

---

## Phase 3: User Story 1 - A session with background work stays running (Priority: P1) 🎯 MVP

**Goal**: An idle session with open tasks shows as running, in background, with the count.

**Independent Test**: A background command running after the turn ends shows "In background · 1 task" under Running.

- [x] T005 [P] [US1] Test launch parsing for each task kind in test/backgroundTasks.test.ts
- [x] T006 [P] [US1] Test running-with-background derivation in test/status.test.ts
- [x] T007 [US1] Derive running with a background count for idle sessions with open tasks in src/core/status.ts
- [x] T008 [US1] Refresh the transcript when a turn ends and pass the count to deriveStatus in src/core/collector.ts
- [x] T009 [P] [US1] "In background · N tasks" text in src/renderer/src/format.ts and calmer running icon in src/renderer/src/icons.tsx

---

## Phase 4: User Story 2 - It finishes when the background work is done (Priority: P1)

**Goal**: Finished only after the work ends and no new turn follows within 15 s.

**Independent Test**: A background command that ends without a new turn turns the session finished within 30 s.

- [x] T010 [P] [US2] Test end parsing (user and queue lines, TaskStop, Monitor events) in test/backgroundTasks.test.ts
- [x] T011 [P] [US2] Test the grace period, wake-up turn and unknown count in test/status.test.ts
- [x] T012 [US2] 15 s grace (BACKGROUND_GRACE_MS) and finished-since-end-of-work in src/core/status.ts
- [x] T013 [US2] Test ledger tracking and on-demand refresh in test/transcripts.test.ts

---

## Phase 5: User Story 3 - Old and stray tasks don't keep a session running (Priority: P2)

**Goal**: Tasks of earlier processes, expired Monitors, lost tasks and other sessions' ends don't count.

**Independent Test**: A task launched before the current process started is not counted.

- [x] T014 [P] [US3] Test earlier-process, Monitor timeout, 24 h loss and other-session ends in test/backgroundTasks.test.ts
- [x] T015 [US3] Count only tasks since the process start, expire timed Monitors and 24 h-old tasks, end only own ids in src/core/backgroundTasks.ts

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T016 Skip request-copy lines, regex-gate launch parsing, cap launch lines at 256 KB in src/core/backgroundTasks.ts
- [x] T017 Don't mark Claude active for the limits schedule on background-only sessions in src/main/worker.ts

---

## Dependencies & Execution Order

- Setup → Foundational → US1 → US2; US3 depends only on Foundational.
- Display (T009) can run in parallel with the status work (T007, T008).

## Notes

- Status derivation as a whole is in 001-session-tracking; the limits schedule in 004-plan-limits.
