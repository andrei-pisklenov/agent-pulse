# Implementation Plan: Quick Switcher and Shortcuts

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Two global shortcuts: ⌃⌥C opens a Spotlight-style switcher over the session list, ⌃⌥P brings up the panel. The
main process registers the shortcuts with Electron's `globalShortcut`, records which ones registered, and owns a
frameless switcher window that loads the shared renderer bundle at `#switcher`. The React `Switcher` filters,
tabs, selects, opens and snoozes through the same IPC calls as the panel. Settings › General has a shortcut
recorder that pauses the shortcuts while it listens.

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Electron 45 (`globalShortcut`, `BrowserWindow`, `screen`), React 19

**Storage**: `hotkey`, `panelHotkey` and `features.quickSwitcher` in `~/Library/Application Support/agent-pulse/settings.json`
(loading and defaults: 009-settings-and-setup)

**Testing**: none for this feature; filter, tab and accelerator logic sit in renderer components without tests

**Target Platform**: macOS 13 or later, Apple Silicon

**Project Type**: desktop-app (menu-bar app)

**Performance Goals**: no polling of its own; the switcher shows the latest snapshot at once and updates with each
snapshot (every 1.5 s at most, only when something changed).

**Constraints**: window 560 × 420, frameless, popover vibrancy, always on top, visible on all Spaces and over
full-screen apps; hides on blur.

**Scale/Scope**: tens of sessions in the list.

## Constitution Check

- ✅ **I. Glanceable and Out of the Way**: the switcher is the one window that takes focus (`app.focus({ steal: true })`);
  that is acceptable because the user summons it explicitly, and it hides as soon as it loses focus. The panel
  shortcut shows the panel without focus (inactive). Defaults need no setup; the switcher can be switched off.
- ✅ **II. Light on the Mac**: shortcuts cost nothing until pressed and the switcher window is created only on
  first use; once created it is hidden rather than destroyed and keeps receiving snapshots (cost recorded under
  Complexity Tracking).
- ✅ **III. Local-First and Private**: shows only the local snapshot; nothing leaves the Mac.
- ✅ **IV. Fragile Sources Are Contained**: reads no upstream source.
- ⚠️ **V. Tested Core**: the filter and accelerator-building logic live in renderer components without Vitest tests.
  Moving `results` filtering and `acceleratorOf` into `src/shared` with tests would close the gap.

## Project Structure

### Documentation (this feature)

```text
specs/007-quick-switcher/
├── spec.md
├── plan.md
├── research.md
└── tasks.md
```

### Source Code (repository root)

```text
src/main/
└── index.ts                    # registerHotkeys, togglePanel, showSwitcher, pauseHotkeys, closeSwitcher
src/preload/
└── index.ts                    # closeSwitcher, pauseHotkeys, openSession, snooze bridge
src/renderer/src/
├── main.tsx                    # #switcher route
├── Switcher.tsx                # search, tabs, list, keys
├── format.ts                   # sourceLabel, formatAge
├── icons.tsx                   # IconSearch, StatusIcon
├── styles.css                  # quick switcher styles
└── settings/
    ├── ui.tsx                  # ShortcutRecorder, Keycaps
    └── GeneralPage.tsx         # Shortcuts group
src/shared/
└── types.ts                    # hotkey, panelHotkey, features.quickSwitcher, SetupStatus.shortcuts
```

**Structure Decision**: The switcher is a route of the single renderer bundle, so it shares components and styles
with the panel; shortcut registration stays in the main process, which owns the windows.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Switcher window kept hidden after first use (II: background memory, snapshot messages to a hidden renderer) | The window is created on first press and re-shown on later presses without reloading the renderer | Destroying it on blur would reload the renderer on every press; no measurement or decision on this is recorded |
| Filter and accelerator logic without tests (V) | Small renderer-only logic, written with the UI | Not yet moved to `src/shared` with tests; open gap |
