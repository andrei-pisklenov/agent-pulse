# Data Model: Settings and setup

## Stored file

`~/Library/Application Support/agent-pulse/settings.json` (Electron's `userData` is set to this
folder). One JSON object, written in full (pretty-printed) after every change by `saveStored`; read
once at launch by `loadStored`. A missing, unreadable or invalid file gives the defaults for
everything below.

| Key | Type | Default | Owner |
| --- | --- | --- | --- |
| `settings` | Settings | see below | this feature (storage); each spec for meaning |
| `position` | SavedPosition or `null` | `null` | [002-panel-and-pill](../002-panel-and-pill/data-model.md) |
| `setup` | SetupState | `{ checks: {}, welcomeDone: false }` | this feature |
| `warned` | string[] | `[]` | [006-alerts](../006-alerts/spec.md); non-strings dropped on load; cut to the latest 60 when a warning is added |

The same folder also holds `history.json` (005) and the probe's working folder `probe/` (004); they
are not part of this file.

## Settings

The settings window sends partial changes; the main process merges them over the current settings
one level deep, so nested groups (`features`, `quietHours`, `usageProviders`) are always sent whole.

| Field | Default | Allowed / repaired on load | Meaning in |
| --- | --- | --- | --- |
| `theme` | `glass` | `glass`, `terminal` | 002 |
| `layout` | `auto` | `auto`, `vertical`, `horizontal` | 002 |
| `horizontalStyle` | `chips` | `chips`, `segments`, `ticker` | 002 |
| `density` | `comfortable` | `comfortable`, `compact` | 002 |
| `collapseToPill` | `true` | boolean | 002 |
| `hoverDelayMs` | `300` | clamped to 0–1000; not a number → 300 | 002 |
| `alwaysOnTop` | `true` | boolean | 002 |
| `snapGap` | `0` | 0, 4, 8 | 002 |
| `snapOverDock` | `true` | boolean | 002 |
| `squareCorners` | `false` | boolean | 002 |
| `compactMatchDock` | `true` | boolean | 002 |
| `compactScale` | `1` | clamped to 0.6–1.8; not a number → 1 | 002 |
| `trayIcon` | `crab` | `crab`, `octopus`, `heartbeat`, `rings`, `spark`, `bars`, `text` | 003 |
| `crabDance` | `walk` | `scuttle`, `disco`, `clap`, `jump`, `shimmy`, `walk`, `pinch` | 003 |
| `trayText` | `counts` | `none`, `counts`, `countsAndSession`; anything else → `counts` | 003 |
| `launchAtLogin` | `false` | boolean; effective only in the packaged app | this feature |
| `hotkey` | `Control+Alt+C` | Electron accelerator | 007 |
| `panelHotkey` | `Control+Alt+P` | Electron accelerator | 007 |
| `features.paceForecast` | `true` | boolean; missing key → default | 004 |
| `features.pendingQuestion` | `true` | boolean; missing key → default | 001 |
| `features.blockedTime` | `true` | boolean; missing key → default | 001 |
| `features.quickSwitcher` | `true` | boolean; missing key → default | 007 |
| `notifyWaiting` | `true` | boolean | 006 |
| `sound` | `true` | boolean | 006 |
| `notifyAfterMinutes` | `0` | 0, 1, 5, 15 | 006 |
| `quietHours` | `{ enabled: false, from: "22:00", to: "08:00" }` | `HH:MM` local; missing key → default | 006 |
| `limitWarnPercent` | `90` | 0 (never), 80, 90, 95 | 006 |
| `warnRunOut` | `true` | boolean | 006 |
| `tokenMetric` | `noCacheRead` | `noCacheRead`, `all` | 005 |
| `usageProviders` | `{ claude: true, codex: true }` | object of booleans; legacy `"claude"` → only Claude, `"codex"` → only Codex, other values or missing keys → defaults | 008 |
| `limitsCheckMinutes` | `0` (automatic) | ≥ 0; negative or not a number → 0; see migration | 004 |

Values not listed as repaired are taken as stored.

### Migration of `limitsCheckMinutes`

| Stored | Loaded as |
| --- | --- |
| `limitsCheckMinutes` present and ≥ 0 | that value |
| absent, `limitsRefreshMinutes` a positive number other than 5 | the old value (an interval picked on purpose) |
| absent, `limitsRefreshMinutes` 5, missing or invalid | 0 (the old fixed 5-minute default gives way to automatic checks) |

`limitsRefreshMinutes` is removed from the settings on load.

## SetupState (stored as `setup`)

| Field | Type | Meaning |
| --- | --- | --- |
| `checks` | map of `terminal` / `iterm` / `notifications` → CheckState | Last saved result of each permission test; `sent` is never stored. |
| `welcomeDone` | boolean | The welcome guide was finished (Skip, Esc or the last step). |

### CheckState transitions

```text
unchecked ──Test (app not running)─────────▶ notRunning
unchecked / any ──Test (Automation allowed)─▶ ok
unchecked / any ──Test (refused, -1743)─────▶ denied
unchecked / any ──Test (other error)────────▶ failed
unchecked / any ──Send a test───────────────▶ sent (in memory only)
sent ──Yes─────────────────────────────────▶ ok
sent ──No──────────────────────────────────▶ denied (and System Settings opens)
(notifications not supported) ─────────────▶ failed
```

A check in `ok` shows no test button; every other state offers one.

## SetupStatus (computed, sent to the settings window)

| Field | Source |
| --- | --- |
| `sources.claudeCode` | `~/.claude/projects` exists |
| `sources.claudeDesktop` | `~/Library/Application Support/Claude/claude-code-sessions` exists |
| `sources.vscode` | a folder `anthropic.claude-code*` in `~/.vscode/extensions` |
| `sources.codex` | `CODEX_HOME` or `~/.codex` exists |
| `checks` | `terminal`, `iterm` (if installed), `notifications`, each with its state (`sent` while pending) |
| `shortcuts.hotkey`, `shortcuts.panelHotkey` | whether registration succeeded (007) |
| `loginItemAvailable` | the app is packaged |
| `welcomeDone` | from SetupState |

Derived counts:
- **Checks left** (sidebar, Setup banner): checks whose state is not `ok`.
- **Setup problems** (menu "Finish setup"): checks in `denied` + taken shortcuts + 1 if neither Claude Code nor Codex was found.
