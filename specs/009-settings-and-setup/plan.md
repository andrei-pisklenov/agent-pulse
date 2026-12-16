# Implementation Plan: Settings and setup

**Branch**: none (living spec on main) | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

The main process loads `settings.json` once at launch (`loadStored`), keeps settings, position,
setup state and remembered warnings in memory, and writes the whole file after every change
(`saveStored`). `applySettings` merges each change, applies it to the panel, hotkeys, login item and
collector, and broadcasts it to every open renderer. `SettingsWindow` creates the settings window on
demand and destroys it on close; it shows the Dock icon only while the window exists. The renderer's
`SettingsApp` hosts the five pages, the search and the welcome guide. Setup data (`SetupStatus`) is
computed in the main process from `setup.ts` (sources found, Automation tests, System Settings URLs),
the saved check results and the hotkey registration. Decisions are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Electron 45 (`BrowserWindow`, `app.setLoginItemSettings`, `Notification`, `shell`, `Menu`), React 19; `osascript` and `pgrep` from macOS for the Automation test. No runtime npm dependencies.

**Storage**: `~/Library/Application Support/agent-pulse/settings.json`, synchronous read at launch and synchronous whole-file write after each change; see [data-model.md](./data-model.md).

**Testing**: Vitest exists for `src/core` and `src/shared`. This feature has no automated tests (see Complexity Tracking). Checked by hand in the installed app.

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first. Launch at login needs the packaged app.

**Project Type**: desktop-app (menu-bar app, `LSUIElement`, so there is no Dock icon unless the settings window is open).

**Performance Goals**:
- No cost while the settings window is closed: the window and its renderer are destroyed.
- While open, its clock refreshes every 30 s, and it receives snapshots like the panel.
- The Setup status is recomputed only when asked: the window opens, a check or the welcome flag changes, or hotkeys are re-registered.
- The Automation test spawns `pgrep`, then `osascript` (timeout 120 s), only when the user clicks Test.

**Constraints**:
- The settings file must be read leniently and must keep reading every older format.
- A write failure must not interrupt the app.
- Setup checks must never prompt macOS without a click.

**Scale/Scope**: One small JSON file (about 30 settings); five pages; three permission checks; four sources.

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ Every option has a default, so a new user needs no settings. The window opens only on request, plus once for the first-launch guide. Setup explains each problem in plain words with a single fix button.
- **II. Light on the Mac** ✅ A closed settings window is destroyed. Setup tests run only on click. The settings file is written only on change.
- **III. Local-First and Private** ✅ The only file written is `settings.json` in the app's own folder. Source detection checks that folders exist and reads nothing inside them. The Automation test only counts windows. Setup says "Nothing leaves it".
- **IV. Fragile Sources Are Contained** ✅ Source folders, the AppleScript refusal codes and the System Settings URLs are named in the spec. A missing folder shows "Not used", and an unknown error shows "failed" with "Test again", never a crash.
- **V. Tested Core** ⚠️ The `loadStored` repairs and migrations are untested, and they guard user data across versions. See Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/009-settings-and-setup/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── main/
│   ├── settings.ts          # Stored schema, loadStored (defaults, repairs, migrations), saveStored
│   ├── settingsWindow.ts    # on-demand window, Dock icon while open, pending navigation, https links
│   ├── setup.ts             # findSources, testAutomation (pgrep + osascript), privacyUrl
│   └── index.ts             # applySettings, setupStatus, runCheck/confirmCheck, setupProblems,
│                            # syncLoginItem, app menu, finishWelcome, welcome on first launch
├── preload/
│   └── index.ts             # setSettings, openSettings, onNavigate, onSetup, runCheck, confirmCheck,
│                            # openPrivacySettings, finishWelcome
├── shared/
│   └── types.ts             # Settings, defaultSettings, SettingsPage, CheckId, CheckState, SetupStatus
└── renderer/
    └── src/
        └── settings/
            ├── SettingsApp.tsx  # sidebar, search, status line, page routing, welcome sheet
            ├── SetupPage.tsx    # banner, sources, permission checks, shortcuts, login, guide
            ├── Welcome.tsx      # four-step first-launch guide
            ├── GeneralPage.tsx  # launch at login, alerts, shortcuts, session rows, about line
            ├── ui.tsx           # shared controls: Group, Row, Switch, Segmented, Select, keycaps
            └── settings.css     # native settings window styling
```

**Structure Decision**: Storage and every effect of a setting stay in the main process, the only
place that can touch windows, the login item and files. The settings window is a thin renderer
that sends partial changes and shows what the main process broadcasts. Pages owned by other
features (Panel, Menu bar, Usage, parts of General) are hosted here but specified in their own
folders.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `loadStored` repairs and migrations have no unit tests (V) | They read Electron's `userData` path directly, so they were written next to the Electron code | Not justified long-term: the parse-and-repair step can move to `src/shared` as a pure function of the raw JSON, with Vitest tests for each migration; this is the open follow-up |
| The Automation test spawns `osascript`, which can wait up to 120 s (II) | macOS shows its permission prompt only when an Apple Event is sent, and the prompt keeps `osascript` waiting until answered | It runs only on a click, once at a time per row, and is bounded by the timeout |
