---
description: "Task list for the menu-bar icon (delivered)"
---

# Tasks: Menu-bar icon

**Input**: Design documents from `/specs/003-menu-bar-icon/`

**Prerequisites**: plan.md, spec.md, research.md

**Tests**: This feature has no automated tests (see plan.md, Complexity Tracking). Each story's Independent Test in spec.md is checked by hand in the installed app.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define `TrayIcon`, `CrabDance`, `CRAB_DANCES`, `TrayText`, `RUNNING_MARK` and their defaults in src/shared/types.ts
- [x] T002 [P] Expose `setTrayImage` to the renderer in src/preload/index.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Create the `Tray` with an empty image and the "Agent Pulse" tooltip, and set images from PNG data URLs as cached template images, in src/main/index.ts
- [x] T004 Derive the tray mood from the snapshot and drive a frame timer with a frame cache in src/renderer/src/useTrayIcon.ts, called from src/renderer/src/App.tsx

**Checkpoint**: Frames drawn in the panel renderer appear in the menu bar.

---

## Phase 3: User Story 1 - Counts in the menu bar (Priority: P1) 🎯 MVP

**Goal**: `!N ▶N ✓N` next to the icon, with an optional limit percentage.

**Independent Test**: spec.md, User Story 1.

- [x] T005 [US1] Build the tray title (counts without snoozed waits, zero counts left out, per-provider percentage, "◆" for text only, monospaced digits) in `updateTrayTitle` in src/main/index.ts

---

## Phase 4: User Story 2 - A crab whose mood says what is going on (Priority: P1)

**Goal**: The pixel crab with asleep, puzzled, working and waving moods and seven dances.

**Independent Test**: spec.md, User Story 2.

- [x] T006 [P] [US2] Draw the crab's poses and the seven dances, with raised claws when one waits while others run, in src/renderer/src/crab.ts
- [x] T007 [US2] Add the pixel "?" and "Z" glyphs and the crab wrapper in src/renderer/src/trayIcon.ts
- [x] T008 [US2] Keep the frame counter in a ref so mood changes don't restart the animation, and tick at 2 fps with a stride of 4 when asleep, in src/renderer/src/useTrayIcon.ts

---

## Phase 5: User Story 3 - A short menu from the icon (Priority: P2)

**Goal**: Sign-in and setup lines, limits, up to 8 sessions, quick switches, Refresh, Settings, Quit.

**Independent Test**: spec.md, User Story 3.

- [x] T009 [US3] Build the menu on every left or right click in `buildMenu` in src/main/index.ts
- [x] T010 [US3] Open the same menu from the panel's menu button through `showMenu` in src/renderer/src/VerticalPanel.tsx and src/renderer/src/Strip.tsx

---

## Phase 6: User Story 4 - Pick another icon and preview it (Priority: P3)

**Goal**: Octopus, heartbeat, rings, spark, bars and text only, with a live preview.

**Independent Test**: spec.md, User Story 4.

- [x] T011 [P] [US4] Draw the octopus, heartbeat, limit rings, spark and signal bars, and decide which icons animate in which mood (`isAnimated`), in src/renderer/src/trayIcon.ts
- [x] T012 [US4] Build Settings › Menu bar (menu-bar preview at work, icon choices, dance chips for the crab, text choice) in src/renderer/src/settings/MenuBarPage.tsx

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T013 Drop the coloured waiting accent and the near-limit sweat drop; keep every icon a template image, in src/renderer/src/trayIcon.ts and src/renderer/src/crab.ts
- [x] T014 [P] Move every option out of the menu into the settings window, leaving the slim menu, in src/main/index.ts

---

## Dependencies & Execution Order

- Setup → Foundational → stories. US1 needs only the Tray (T003). US2 and US4 need the frame pipeline (T004). US3 needs the Tray.
- Polish follows the stories it touches.

## Notes

- Limits and their reset texts (004, 008), session status and snooze (001), the panel items (002) and the setup count (009) are used here, not defined.
- Open follow-up (plan.md, Complexity Tracking): move `isAnimated` and the mood derivation to `src/shared` and test them.
