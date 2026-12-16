---
description: "Tasks for Quick Switcher and Shortcuts (delivered)"
---

# Tasks: Quick Switcher and Shortcuts

**Input**: Design documents from `/specs/007-quick-switcher/`

**Prerequisites**: plan.md, spec.md, research.md

**Tests**: None exist for this feature (see the gap in plan.md).

**Organization**: Tasks are grouped by user story. All are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1…US4)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Add hotkey, panelHotkey and features.quickSwitcher with defaults Control+Alt+C, Control+Alt+P and on in src/shared/types.ts
- [x] T002 [P] Route `#switcher` to the Switcher component in src/renderer/src/main.tsx
- [x] T003 [P] Expose closeSwitcher and pauseHotkeys over IPC in src/preload/index.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T004 Register both global shortcuts, record which registered, and re-register on settings changes in src/main/index.ts
- [x] T005 Unregister all shortcuts on quit in src/main/index.ts

**Checkpoint**: Shortcuts fire actions and report their status.

---

## Phase 3: User Story 1 - Find and open a session from the keyboard (Priority: P1) 🎯 MVP

**Goal**: ⌃⌥C opens a Spotlight-style list; typing filters; ↵ opens.

**Independent Test**: Press ⌃⌥C, type part of a project name, press ↵; the session opens and the switcher closes.

- [x] T006 [US1] Create the 560 × 420 switcher window on the display under the pointer, on all Spaces, hidden on blur, in src/main/index.ts
- [x] T007 [US1] Search field, word filter over title, project, pending question and source, selection by keys and pointer in src/renderer/src/Switcher.tsx
- [x] T008 [US1] Open on ↵ or click, close on Esc, hide the switcher when a session opens, in src/renderer/src/Switcher.tsx and src/main/index.ts
- [x] T009 [P] [US1] Switcher styles for both themes in src/renderer/src/styles.css

---

## Phase 4: User Story 2 - Narrow to what matters (Priority: P2)

**Goal**: Tabs with counts and ⌘S snooze inside the switcher.

**Independent Test**: ⇥ shows only waiting sessions; ⌘S snoozes the selected one.

- [x] T010 [US2] Tabs All / Needs input / Running / Unread with counts, cycled by ⇥ and ⇧⇥, in src/renderer/src/Switcher.tsx
- [x] T011 [US2] ⌘S toggles a 15-minute snooze on a selected waiting session in src/renderer/src/Switcher.tsx
- [x] T012 [P] [US2] Row with status icon, project, source label and age, plus the pending question, using src/renderer/src/format.ts and src/renderer/src/icons.tsx

---

## Phase 5: User Story 3 - Bring up the panel from the keyboard (Priority: P2)

**Goal**: ⌃⌥P shows the panel fully open, or switches it between open and resting.

**Independent Test**: With the panel at rest, ⌃⌥P opens it fully; again, it rests.

- [x] T013 [US3] togglePanel: show and expand when hidden, else toggle forced expansion, in src/main/index.ts
- [x] T014 [US3] The find shortcut toggles the panel when the quick switcher is off, in src/main/index.ts

---

## Phase 6: User Story 4 - Change the shortcuts and see conflicts (Priority: P3)

**Goal**: Click-and-press shortcut recording with conflict reporting.

**Independent Test**: Record ⌃⌥K for "Find a session"; it works at once. A shortcut another app holds shows "Another app uses these keys".

- [x] T015 [US4] ShortcutRecorder: pause shortcuts, keys by position, require ⌃/⌥/⌘, Esc or blur cancels, in src/renderer/src/settings/ui.tsx
- [x] T016 [US4] Shortcuts group with both recorders and the quick-switcher switch in src/renderer/src/settings/GeneralPage.tsx
- [x] T017 [US4] Pause and resume global shortcuts on request; report taken shortcuts in SetupStatus in src/main/index.ts

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T018 [P] Keycaps rendering of accelerators (⌃ ⌥ ⇧ ⌘ symbols) in src/renderer/src/settings/ui.tsx

---

## Dependencies & Execution Order

- Setup → Foundational → US1. US2 builds on US1's component; US3 and US4 depend only on Foundational.

## Notes

- Shortcut status on the Setup page and in the welcome guide is rendered by 009-settings-and-setup.
- Snooze and opening rules are in 001-session-tracking; the panel's open and resting forms in 002-panel-and-pill.
