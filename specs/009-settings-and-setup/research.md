# Research: Settings and setup

## A settings window instead of menu submenus

- **Decision**: Options live in their own settings window (Settings… or ⌘,) with Setup, General,
  Panel, Menu bar and Usage pages, styled like a native macOS settings window. The menu-bar menu
  keeps only the limits, the active sessions and a few quick switches (commit "Settings: a settings
  window, a slim menu and a setup guide").
- **Rationale**: The menu-bar menu had grown into six submenus of options. A window can show
  previews, explain options and test permissions, which a menu cannot.
- **Alternatives considered**: Options in menu-bar submenus (the previous design, removed). The
  original design notes still said "selectable in the menu-bar menu" until they were updated to
  "the settings window".

## The window exists only while open

- **Decision**: Closing the settings window destroys it. While it exists, the app shows in the Dock
  and the app switcher; otherwise it has none.
- **Rationale**: It costs no memory the rest of the time (code comment in `settingsWindow.ts`; commit
  "the window exists only while open, so it costs nothing when closed"). Showing in the Dock while it
  is open is what other menu-bar apps with a settings window do.
- **Alternatives considered**: None recorded.

## Permission tests the user starts

- **Decision**: Each permission has a test button. Automation is tested by asking Terminal or iTerm
  for its window count. Notifications are tested by sending one and asking the user whether it
  arrived. Results are remembered.
- **Rationale**: macOS can't be asked quietly, so each permission has a test button; the first test
  makes macOS ask once (README, Setup page footer). Asking for the window count is harmless but needs
  the same Automation permission as bringing a tab forward (code comment in `setup.ts`). Whether a
  notification arrived is only known to the user, so "denied" also covers "the user said the test
  notification never came" (comment on `CheckState`).
- **Alternatives considered**: Without a test, macOS asks the first time the app brings a Terminal or
  iTerm tab to the front, or the first time it alerts; that still happens for users who skip Setup.
  Setup names the app to open before its test, since the test needs the app running (commit "Usage:
  one chart per provider, and clearer setup hints").

## Counting only what needs the user

- **Decision**: Setup's source rows count only sessions that need input, run or have finished
  (commit "Usage: one chart per provider, and clearer setup hints"). The menu's "Finish setup" line
  appears only for refused permissions, taken shortcuts or no source found, not for tests never run.
- **Rationale**: Not recorded beyond the commit. The Setup banner says the app "works without them,
  but may not bring every tab to the front or alert you".
- **Alternatives considered**: None recorded. The resulting difference between the sidebar count and
  the menu count is listed as an edge case in the spec.

## A short first-launch guide

- **Decision**: On first launch a four-step guide walks through the same: what was found, the
  permission tests, a look for the panel and the menu bar, and the shortcuts. It is marked done by
  Skip, Esc or finishing, and can be shown again from Setup.
- **Rationale**: It walks through the same as Setup, on first launch (commit
  "Settings: a settings window, a slim menu and a setup guide"). Only finishing, Skip or Esc mark it
  done, so closing the window brings it back at the next launch.
- **Alternatives considered**: None recorded.

## One settings file, read leniently

- **Decision**: Settings, panel position, setup results and remembered warnings live in one
  `settings.json` in `~/Library/Application Support/agent-pulse`, written whole after each change.
  Loading fills in defaults and repairs or migrates older values.
- **Rationale**: The file survives installs and updates (constitution: user data must survive and
  older formats must be read). A failed write is not fatal: the next change tries again (code comment
  in `settings.ts`).
- **Migrations recorded in code and commits**:
  - `usageProviders` was a single choice, `claude`, `codex` or `both`. It became a pair of
    switches, so any mix works, including neither; the old choice carries over (commit "Codex: show
    Codex sessions, limits and usage next to Claude").
  - `limitsRefreshMinutes` had a fixed 5-minute default. It gave way to automatic checks in
    `limitsCheckMinutes` (0). Installs on the old default move to automatic, and an interval picked
    on purpose is kept (commit "Limits: check automatically, more often while sessions run").
  - `trayText` values from older versions fall back to `counts`.
  - `compactScale` and `hoverDelayMs` are clamped to their slider ranges.
- **Alternatives considered**: None recorded.

## Launch at login only for the packaged app

- **Decision**: The login item is set only when the app is packaged; elsewhere the switch is
  disabled. The setting is re-applied at every launch.
- **Rationale**: Only a packaged app can be a login item (code comment in `index.ts`). Re-applying at
  launch keeps the macOS login item in step with the stored setting.
- **Alternatives considered**: None recorded.
