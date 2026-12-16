---
description: "Tasks for Session Tracking (delivered)"
---

# Tasks: Session Tracking

**Input**: Design documents from `/specs/001-session-tracking/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Vitest unit tests for the core logic, listed under the story they cover.

**Organization**: Tasks are grouped by user story. All are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1…US7)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define source paths for status files, transcripts and the desktop store in src/core/paths.ts
- [x] T002 [P] Define Session, SessionStatus, RawStatus and AttentionStats in src/core/types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Read live status files, skip dead processes and non-interactive kinds in src/core/liveSessions.ts
- [x] T004 [P] Read desktop session records changed in the last 24 h in src/core/desktopSessions.ts
- [x] T005 [P] List main and subagent transcripts and read them incrementally in src/core/transcripts.ts
- [x] T006 Run the collector in a utility process: 1.5 s status poll, 10 s desktop and transcript poll, snapshot posted only on change, in src/main/worker.ts
- [x] T007 Start the worker with the user-data folder and restart it 2 s after a crash in src/main/index.ts

**Checkpoint**: Sources are read off the main process.

---

## Phase 3: User Story 1 - See which session needs me (Priority: P1) 🎯 MVP

**Goal**: Every session with a derived status, needs-input first.

**Independent Test**: Three sessions in waiting, busy and just-finished states show as needs input, running and finished within 2 s.

- [x] T008 [P] [US1] Test finished/idle derivation and ordering in test/status.test.ts
- [x] T009 [US1] Derive needs input / running / finished / idle with deriveStatus and order with compareSessions in src/core/status.ts
- [x] T010 [US1] Build sessions from live files, dedupe by session id, title, project, model, hide the probe folder in src/core/collector.ts

---

## Phase 4: User Story 2 - Know what a waiting session is asking (Priority: P1)

**Goal**: The question or permission a waiting session needs, as one short line.

**Independent Test**: A pending AskUserQuestion shows its question; a pending Bash call shows "Allow Bash: <description>".

- [x] T011 [P] [US2] Test question, permission and last-line fallbacks in test/pending.test.ts
- [x] T012 [US2] Parse the transcript tail (256 KB, cached by size, clipped to 240 chars) in src/core/pending.ts
- [x] T013 [US2] Attach pendingPrompt to waiting sessions only in src/core/collector.ts

---

## Phase 5: User Story 3 - Jump to a session (Priority: P1)

**Goal**: One click opens the session where it lives.

**Independent Test**: Clicking a terminal session's row brings its Terminal tab to the front.

- [x] T014 [US3] Open by desktop deep link, VS Code link, Terminal/iTerm tab by tty, owning app, or `claude --resume` in src/main/openSession.ts
- [x] T015 [US3] Handle the open request, mark the session read and open it in src/main/index.ts

---

## Phase 6: User Story 4 - Clear "finished" by looking (Priority: P2)

**Goal**: Finished means unseen.

**Independent Test**: Focusing a finished desktop session in the Claude app turns it idle within about 12 s.

- [x] T016 [US4] Clear finishedAt when the desktop app's lastFocusedAt is later, in src/core/status.ts
- [x] T017 [US4] markRead for opened or dismissed sessions, persisted state in state.json, in src/core/collector.ts and src/main/worker.ts
- [x] T018 [P] [US4] Dismiss button on finished rows in src/renderer/src/parts.tsx

---

## Phase 7: User Story 5 - Snooze a question that can wait (Priority: P2)

**Goal**: A 15-minute snooze that removes a wait from counts and alerts.

**Independent Test**: Snoozing a waiting session lowers the needs-input counts and shows the minutes left.

- [x] T019 [US5] Store, expire and persist snoozes, drop them when the session stops waiting, in src/core/collector.ts
- [x] T020 [P] [US5] Snooze/wake button (15 min) and snoozed row text in src/renderer/src/parts.tsx
- [x] T021 [P] [US5] Leave snoozed sessions out of alerts and the menu-bar "!" count with needsYou in src/main/alerts.ts, and out of the pill and menu-bar icon waiting counts in src/renderer/src/Pill.tsx and src/renderer/src/useTrayIcon.ts

---

## Phase 8: User Story 6 - Recently ended desktop sessions (Priority: P3)

**Goal**: Desktop sessions active in the last 24 h stay listed as ended.

**Independent Test**: A closed desktop session from an hour ago is listed as ended and opens in the Claude app.

- [x] T022 [US6] List non-running, non-archived desktop sessions active within 24 h as ended in src/core/collector.ts

---

## Phase 9: User Story 7 - How long sessions waited on me today (Priority: P3)

**Goal**: Today's total wait, longest wait and number of waits.

**Independent Test**: A 5-minute wait shows "Waited on you 5m today".

- [x] T023 [US7] Record finished waits, add open waits from midnight, reset at local midnight in src/core/collector.ts
- [x] T024 [P] [US7] Show the wait stats in the totals and the blocked badge in src/renderer/src/parts.tsx

---

## Phase 10: Polish & Cross-Cutting Concerns

- [x] T025 [P] Worktree folders show the repository name (projectName) with a test in test/status.test.ts
- [x] T026 [P] Status labels and ages in src/renderer/src/format.ts

---

## Dependencies & Execution Order

- Setup → Foundational → user stories. US1 is required by every other story; US2–US7 depend only on US1.
- US5 display (T020) and alerts (T021) can run in parallel after T019.

## Notes

- Background work that keeps an idle session running is in 011-background-tasks.
- Panel layout of rows is in 002-panel-and-pill; alerts in 006-alerts; Codex rows in 008-codex.
