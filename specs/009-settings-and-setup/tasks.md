---
description: "Task list for settings and setup (delivered)"
---

# Tasks: Settings and setup

**Input**: Design documents from `/specs/009-settings-and-setup/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: This feature has no automated tests (see plan.md, Complexity Tracking). Each story's Independent Test in spec.md is checked by hand in the installed app.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define `Settings`, `defaultSettings`, `SettingsPage`, `CheckId`, `CheckState`, `SetupStatus` and the IPC channels in src/shared/types.ts
- [x] T002 [P] Expose the settings and setup calls (`setSettings`, `openSettings`, `onNavigate`, `onSetup`, `runCheck`, `confirmCheck`, `openPrivacySettings`, `finishWelcome`) in src/preload/index.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Set the data folder to `~/Library/Application Support/agent-pulse` and keep a single instance in src/main/index.ts
- [x] T004 Load `settings.json` with defaults, repairs and migrations, and save it whole after each change, in src/main/settings.ts
- [x] T005 Merge, apply and broadcast every settings change (`applySettings`) in src/main/index.ts

**Checkpoint**: Settings load, apply and persist, even before any window exists.

---

## Phase 3: User Story 1 - Change any setting in one place (Priority: P1) 🎯 MVP

**Goal**: The on-demand settings window with five pages and search.

**Independent Test**: spec.md, User Story 1.

- [x] T006 [US1] Create the settings window on demand (900 × 640, min 760 × 520), show the Dock icon while it exists, destroy it on close, and queue navigation until the renderer is ready, in src/main/settingsWindow.ts
- [x] T007 [US1] Add the app menu (Settings… ⌘,, Hide, Hide Others, Quit, Edit, Window) and `openSettings` in src/main/index.ts
- [x] T008 [US1] Build the sidebar with search, the status line and page routing in src/renderer/src/settings/SettingsApp.tsx
- [x] T009 [P] [US1] Build the shared controls (Group, Row, Switch, Segmented, Select, StatusPill, Keycaps) in src/renderer/src/settings/ui.tsx
- [x] T010 [P] [US1] Build the General page (launch at login, alerts, shortcuts, session rows, about line) in src/renderer/src/settings/GeneralPage.tsx
- [x] T011 [P] [US1] Style the window like native macOS settings in src/renderer/src/settings/settings.css

---

## Phase 4: User Story 2 - See whether setup is complete (Priority: P1)

**Goal**: Sources found, permission tests, shortcut status, banner and problem counts.

**Independent Test**: spec.md, User Story 2.

- [x] T012 [P] [US2] Detect sources and installed terminals, test Automation with `pgrep` and `osascript`, and map checks to System Settings panes, in src/main/setup.ts
- [x] T013 [US2] Compute `SetupStatus`, run and confirm checks (with an in-memory `sent` state), and count setup problems for the menu, in src/main/index.ts
- [x] T014 [US2] Build the Setup page (banner, sources, permission rows, shortcuts, launch at login, "Show again") in src/renderer/src/settings/SetupPage.tsx

---

## Phase 5: User Story 3 - A short welcome on first launch (Priority: P2)

**Goal**: The four-step guide, shown until finished.

**Independent Test**: spec.md, User Story 3.

- [x] T015 [US3] Build the four-step guide with Skip, Back, Continue, Esc and the limited icon choice in src/renderer/src/settings/Welcome.tsx
- [x] T016 [US3] Open the guide at launch until `welcomeDone`, and record it on `finishWelcome`, in src/main/index.ts

---

## Phase 6: User Story 4 - Start at login (Priority: P3)

**Goal**: A login item that follows the setting in the packaged app.

**Independent Test**: spec.md, User Story 4.

- [x] T017 [US4] Sync the macOS login item with `launchAtLogin` at launch and on change, only when packaged, in src/main/index.ts

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T018 Migrate `usageProviders` from the single choice and `limitsRefreshMinutes` to `limitsCheckMinutes`, and clamp `compactScale` and `hoverDelayMs`, in src/main/settings.ts
- [x] T019 [P] Name the app to open before an Automation test, and count only active sessions per source, in src/renderer/src/settings/SetupPage.tsx

---

## Dependencies & Execution Order

- Setup → Foundational → stories. US1 needs T003–T005. US2 and US3 need the window (T006, T008). US4 needs only T005.
- Polish follows the stories it touches.

## Notes

- The Panel, Menu bar and Usage pages and parts of General are specified in 002, 003, 004, 005, 006, 007 and 008; this list covers the window that hosts them.
- Open follow-up (plan.md, Complexity Tracking): move the parse-and-repair step of `loadStored` to `src/shared` and add Vitest tests for each migration.
