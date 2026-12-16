---
description: "Task list for the panel and pill (delivered)"
---

# Tasks: Panel and pill

**Input**: Design documents from `/specs/002-panel-and-pill/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: This feature has no automated tests (see plan.md, Complexity Tracking). Each story's Independent Test in spec.md is checked by hand in the installed app.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Serve the panel, quick switcher and settings window from one renderer bundle, picked by URL hash, in src/renderer/src/main.tsx
- [x] T002 [P] Define `PanelState`, `Edge`, `Orientation`, `Theme`, `LayoutMode`, `COMPACT_SCALE`, `HOVER_DELAY` and the panel defaults in src/shared/types.ts
- [x] T003 [P] Expose `setSize`, `dragStart`, `dragEnd`, `onPanelState` and `showMenu` to the renderer in src/preload/index.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T004 Create the frameless, non-activating `panel` window (status level, all Spaces, vibrancy or transparency by theme) in src/main/panel.ts
- [x] T005 Report the rendered content size with a ResizeObserver and resize the window around the snapped edges, clamped to the snap area, in src/renderer/src/App.tsx and src/main/panel.ts
- [x] T006 Wire the panel to settings, IPC and the second-instance handler in src/main/index.ts

**Checkpoint**: A window that shows inactive, follows its content and stays on top.

---

## Phase 3: User Story 1 - See every session at the screen edge (Priority: P1) 🎯 MVP

**Goal**: The full vertical panel with limits, session groups and totals.

**Independent Test**: spec.md, User Story 1.

- [x] T007 [US1] Build the vertical panel (header, limit bars, Needs input / Running / Finished groups, idle and ended toggle, totals) in src/renderer/src/VerticalPanel.tsx
- [x] T008 [P] [US1] Group sessions and format ages and labels in src/renderer/src/format.ts
- [x] T009 [P] [US1] Draw the status icons, header icons and ring gauge in src/renderer/src/icons.tsx
- [x] T010 [US1] Place the panel at the top-right of the main display on first launch and restore the saved position in src/main/panel.ts

---

## Phase 4: User Story 2 - Rest as a pill, open on purpose (Priority: P1)

**Goal**: The pill at rest, hover intent, click to open, grace period on leave, waiting glow.

**Independent Test**: spec.md, User Story 2.

- [x] T011 [US2] Build the pill (gauges, counts without snoozed sessions, "·"/"quiet", horizontal waiting peek, glow that settles after 20 s) in src/renderer/src/Pill.tsx
- [x] T012 [US2] Implement hover intent (hover delay, 5 px slop), click to open, 600 ms collapse and forced expansion in src/renderer/src/App.tsx
- [x] T013 [US2] Add the pin button that toggles "Rest as a pill" and the menu button in src/renderer/src/VerticalPanel.tsx
- [x] T014 [P] [US2] Style the pill and the waiting ring with opacity-only keyframes in src/renderer/src/styles.css

---

## Phase 5: User Story 3 - Drag to any edge or corner (Priority: P2)

**Goal**: Click-versus-drag, drag from the main process, snapping, shape from edges, remembered position.

**Independent Test**: spec.md, User Story 3.

- [x] T015 [US3] Tell a drag (more than 4 px) from a click and swallow the click after a drop in src/renderer/src/App.tsx
- [x] T016 [US3] Follow the cursor every 16 ms during a drag, snap within 28 px, derive the shape from the edges and save the position in src/main/panel.ts
- [x] T017 [US3] Build the strip (chips, segments, ticker) and its drawer, opening above the strip at the bottom edge, in src/renderer/src/Strip.tsx

---

## Phase 6: User Story 4 - The pill matches the Dock (Priority: P3)

**Goal**: Dock thickness from the work-area inset, pill scale, slider and preview.

**Independent Test**: spec.md, User Story 4.

- [x] T018 [US4] Read the Dock's thickness (ignoring insets under 16 px) and refresh it on display changes and after drags in src/main/panel.ts and src/main/index.ts
- [x] T019 [P] [US4] Compute the pill scale from the Dock or the slider with per-theme base thickness in src/renderer/src/CompactSize.tsx
- [x] T020 [US4] Add "Match the Dock's size", the Pill size slider and the live pill preview to src/renderer/src/settings/PanelPage.tsx

---

## Phase 7: User Story 5 - Make it look right (Priority: P3)

**Goal**: Themes, rows, strip style, corners, gap, snap over the Dock, layout.

**Independent Test**: spec.md, User Story 5.

- [x] T021 [US5] Add the Glass (light and dark) and Terminal HUD themes, compact rows and square corners in src/renderer/src/styles.css
- [x] T022 [US5] Rebuild the window on theme or corner change, and move a snapped panel on gap or snap-over-Dock change, in src/main/panel.ts
- [x] T023 [US5] Add theme, rows, strip style, hover delay, always on top, layout, gap, snap over the Dock and square corners to src/renderer/src/settings/PanelPage.tsx

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T024 Replace the animated box-shadow glow and SVG spinners with transform- and opacity-only animations in src/renderer/src/styles.css and src/renderer/src/icons.tsx
- [x] T025 [P] Carry docs/design-options.md over into specs/002-panel-and-pill/research.md

---

## Dependencies & Execution Order

- Setup (Phase 1) → Foundational (Phase 2) → user stories.
- US1 and US2 share App.tsx and are delivered together; US3 depends on the window from Phase 2; US4 depends on the pill (US2); US5 depends on US1–US3.
- Polish depends on all stories.

## Notes

- Row content, limit bars, totals and snooze belong to 001, 004, 005 and 008; this list covers only where and how they are drawn.
- Open follow-up (plan.md, Complexity Tracking): move `orientationForEdges`, `dockSize` and `compactScale` to `src/shared` or `src/core` and cover them with Vitest tests.
