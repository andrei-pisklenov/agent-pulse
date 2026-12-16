---

description: "Delivered tasks for install and update from source"
---

# Tasks: Install and Update from Source

**Input**: Design documents from `/specs/010-install-and-update/`

**Prerequisites**: plan.md, spec.md, research.md

**Tests**: No automated tests; each story is checked by running its commands (see Independent Test).

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Toolchain and packaging configuration

- [x] T001 Pin Node.js `>=22.12` (`engines`) and Yarn 4.17.1 (`packageManager`) in package.json
- [x] T002 [P] Configure the app id, product name, exact `electronVersion: 45.0.0`, `release/` output and `LSUIElement` in electron-builder.yml

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: A packaged app that can be installed and replaced safely

- [x] T003 Add the `package` script (`electron-vite build && electron-builder --mac --dir`) in package.json
- [x] T004 Set the fixed data folder `~/Library/Application Support/agent-pulse` and the single-instance lock (a second copy quits and shows the running panel) in src/main/index.ts

**Checkpoint**: `yarn package` produces `Agent Pulse.app` under `release/`

---

## Phase 3: User Story 1 - Build and install the app with one command (Priority: P1) 🎯 MVP

**Goal**: `yarn install-app` builds, replaces `/Applications/Agent Pulse.app` and starts it

**Independent Test**: `yarn install && yarn install-app`, then `pgrep -fl "/Applications/Agent Pulse.app"` lists one copy

- [x] T005 [US1] Pick the output folder by architecture, quit running packaged copies and this checkout's dev build, replace and open the app in scripts/install-app.sh
- [x] T006 [US1] Add the `install-app` script (`yarn package && sh scripts/install-app.sh`) in package.json
- [x] T007 [P] [US1] Write the Install section (requirements, commands, the check with `pgrep`, Intel note, unsigned note) in README.md

**Checkpoint**: The app can be installed from a clone

---

## Phase 4: User Story 2 - Update to the latest version (Priority: P2)

**Goal**: `yarn update` pulls `main` and reinstalls only when needed, refusing unsafe checkouts

**Independent Test**: Behind GitHub: lists new commits; run again: "already up to date"; with a tracked change: refuses with exit code 2

- [x] T008 [US2] Refuse off `main` or with tracked changes, pull `--ff-only`, reinstall when new commits came in or the app is missing, check the app runs, list new commits, all inside `main()`, in scripts/update.sh
- [x] T009 [US2] Add the `update` script (`sh scripts/update.sh`) in package.json
- [x] T010 [P] [US2] Describe "update Agent Pulse" and what to do when `yarn update` can't run yet in AGENTS.md
- [x] T011 [P] [US2] Describe updating, and that settings and history are kept, in README.md

**Checkpoint**: Installed apps can be kept current safely

---

## Phase 5: User Story 3 - Let a coding agent install it (Priority: P3)

**Goal**: A pasted prompt, or an agent opened in a fresh clone, installs the app

**Independent Test**: Paste the Quick start prompt into Claude Code on a Mac without the app; it asks before system-wide installs and ends with the app running from `/Applications`

- [x] T012 [US3] Add the Quick start prompt and its one-line `claude` form in README.md
- [x] T013 [P] [US3] Tell agents to offer the install after a clone, check the requirements and ask before system-wide installs in AGENTS.md
- [x] T014 [P] [US3] Import AGENTS.md from CLAUDE.md

**Checkpoint**: Install works without reading the build steps

---

## Phase 6: User Story 4 - Keep data across installs, and uninstall cleanly (Priority: P4)

**Goal**: Data survives installs and updates; uninstalling needs no tool

**Independent Test**: Change a setting, reinstall, the setting is kept; follow the uninstall steps, nothing restarts at login

- [x] T015 [US4] Register the login item only from a packaged app in src/main/index.ts
- [x] T016 [P] [US4] Document the uninstall steps and the data folder in README.md

**Checkpoint**: All four stories work independently

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T017 [P] Describe running with `yarn dev` (quit the installed app first, reopen it after) in AGENTS.md

---

## Dependencies & Execution Order

- Setup (T001–T002) → Foundational (T003–T004) → US1 → US2 (the update reuses `yarn install-app`).
- US3 depends on US1's README Install section; US4 depends on T004 only.
