# Feature Specification: Settings and setup

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Give me a proper macOS settings window instead of a menu full of submenus, with a Setup page that shows where my sessions come from and lets me test the permissions the app needs, a short welcome guide on first launch, launch at login, and settings that survive updates."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Change any setting in one place, and have it stick (Priority: P1)

The user opens Settings from the menu-bar menu, the panel's menu or ⌘, and gets a native-looking window with five pages: Setup, General, Panel, Menu bar and Usage. A search field filters the pages. Every change takes effect at once in the panel, the menu bar and the quick switcher, and is saved, so it survives restarts, reinstalls and updates. When the window is closed it is gone and costs nothing.

**Why this priority**: Every other feature's options live here; without a reliable place to set and keep them, none of the choices matter.

**Independent Test**: Open Settings, switch the panel theme to Terminal HUD: the panel changes at once. Quit and relaunch: the theme is still Terminal HUD. Close the settings window: no window remains, and the Dock icon disappears.

**Acceptance Scenarios**:

1. **Given** the settings window is closed, **When** the user picks "Settings…" in the menu-bar menu, **Then** the window opens on the Setup page, the app appears in the Dock and the app switcher, and the window comes to the front.
2. **Given** the window is open on any page, **When** the user picks "Settings…" again, **Then** the same window comes to the front (restored if minimised); no second window opens.
3. **Given** the user types "dock" in the search field, **When** the list filters, **Then** only Panel remains; **When** nothing matches, **Then** the list says "No settings match".
4. **Given** any setting changes, **When** the user changes it, **Then** the panel, menu bar and switcher show the change without a restart, and the change is written to `settings.json`.
5. **Given** the window is open, **When** the user closes it, **Then** the window is destroyed and the Dock icon goes away.

---

### User Story 2 - See whether setup is complete (Priority: P1)

The Setup page shows where sessions come from on this Mac (Claude Code in Terminal and iTerm, the Claude desktop app, the VS Code extension, Codex), tests the permissions the app needs (Automation for Terminal and iTerm, Notifications), shows whether the two global shortcuts work, and offers launch at login. macOS can't be asked quietly about permissions, so each one has a test button; the first test makes macOS ask once. Results are remembered.

**Why this priority**: A refused Automation permission silently breaks "click a row to open its Terminal tab", and refused notifications silently break alerts; the user needs one place that says what works.

**Independent Test**: On a Mac with Terminal open, click Test on "Automation · Terminal": macOS asks once; allow it, and the row turns to "Works" and stays so after a restart.

**Acceptance Scenarios**:

1. **Given** Terminal is running and Automation was never asked, **When** the user clicks Test, **Then** macOS shows its Automation prompt, and the row shows "Works" if allowed or "macOS said no. Turn it on in System Settings." with an "Open System Settings" button if refused.
2. **Given** Terminal is not running, **When** the user clicks Test, **Then** the row says "Open Terminal first, then test again."
3. **Given** the user clicks "Send a test" on Notifications, **When** the test notification is sent, **Then** the row asks "A test notification went out. Did you see it?" with Yes and No; Yes marks it working, No marks it refused and opens the Notifications pane of System Settings.
4. **Given** every check works, a source was found and both shortcuts registered, **When** the page shows, **Then** a green "Everything's ready" banner appears.
5. **Given** iTerm is not installed, **When** the page shows, **Then** there is no iTerm row.
6. **Given** another app holds a shortcut, **When** the page shows, **Then** that shortcut is marked "Taken" and the banner says "A shortcut needs new keys" (unless a more important problem is shown).

---

### User Story 3 - A short welcome on first launch (Priority: P2)

On the very first launch the settings window opens with a four-step guide: what Agent Pulse is and what it found on this Mac, the permission tests, a choice of panel theme and menu-bar icon, and the shortcuts with launch at login. It can be skipped and shown again from Setup.

**Why this priority**: New users get to a working setup without reading docs, but the app is usable without the guide.

**Independent Test**: Start with no `settings.json`: the settings window opens with the guide's first step. Press Esc: the guide closes and does not come back at the next launch.

**Acceptance Scenarios**:

1. **Given** the guide was never finished, **When** the app starts, **Then** the settings window opens with the guide.
2. **Given** step 1, **When** the user presses Skip or Esc, **Then** the guide closes and is marked done.
3. **Given** step 4, **When** the user presses "Start using Agent Pulse", **Then** the guide closes and is marked done.
4. **Given** the guide is open, **When** the user closes the settings window without finishing, **Then** the guide opens again at the next launch.
5. **Given** the guide was finished, **When** the user presses "Show again" on Setup, **Then** it opens at step 1.

---

### User Story 4 - Start at login (Priority: P3)

The user switches on "Launch at login" (on General, Setup or the guide's last step) so the panel is there after a restart. It works only in the packaged app; elsewhere the switch is disabled with the hint "Works in the installed app only".

**Why this priority**: Convenient, but the user can start the app by hand.

**Independent Test**: In the installed app switch on "Launch at login": Agent Pulse appears under System Settings › General › Login Items. Switch it off: it disappears.

**Acceptance Scenarios**:

1. **Given** the packaged app, **When** the user switches "Launch at login" on, **Then** the app is registered as a login item.
2. **Given** a development build, **When** the page shows, **Then** the switch is disabled with "Works in the installed app only".
3. **Given** the setting and the macOS login item disagree at launch, **When** the app starts, **Then** the login item is changed to match the setting.

### Edge Cases

- `settings.json` is missing, unreadable or not valid JSON: every setting, the panel position, the setup results, the welcome flag and the remembered limit warnings start from their defaults.
- The file comes from an older version: missing settings get their defaults; nested option groups (features, quiet hours, usage providers) are completed key by key; values that are no longer allowed fall back (see FR-021).
- Writing `settings.json` fails (disk full, permissions): the change still applies in the running app, and the next change tries to write again.
- The menu and the sidebar count problems differently: the menu's "Finish setup" count includes only refused permissions, taken shortcuts and "no source found", while the sidebar and Setup page count every permission that is not yet working, including untested ones. On a fresh install the sidebar can say "3 checks left" while the menu shows no "Finish setup" line.
- The Automation test waits for the user to answer macOS's prompt for up to 120 seconds; meanwhile its button says "Testing…" and is disabled.
- A pending notification test ("sent") is not saved; after a restart the row shows its last saved result.
- A link in the settings window opens in the default browser only when it is an `https://` link; any other new-window request is refused.
- With neither Claude Code nor Codex found, the banner says "No Claude Code or Codex sessions found yet", ahead of any checks left.

## Requirements *(mandatory)*

### Functional Requirements

**Settings window**

- **FR-001**: The system MUST open one settings window from "Settings…" in the menu-bar menu or the panel's menu, from ⌘, while the app is in front, from "Finish setup" (Setup page) and from a limit-warning notification (Usage page, see [006-alerts](../006-alerts/spec.md)). Opening it again MUST bring the existing window to the front, restoring it if minimised, and switch to the requested page.
- **FR-002**: The window MUST open at 900 × 640 pt, be resizable down to 760 × 520 pt, use the macOS sidebar material with an inset title bar, and not go full screen. A new window MUST start on the Setup page.
- **FR-003**: While the window exists, the app MUST show in the Dock and the app switcher, with an app menu offering Settings… (⌘,), Hide, Hide Others, Quit (⌘Q), Edit and Window. Closing the window MUST destroy it and hide the Dock icon again; otherwise the app has no Dock icon.
- **FR-004**: The sidebar MUST list Setup, General, Panel, Menu bar and Usage, filtered by a search field that matches page names and keywords, and show "No settings match" when none does. Setup MUST carry an orange dot when checks are left or a problem exists.
- **FR-005**: The sidebar's status line MUST read "N check(s) left", else "Setup needs you" when a shortcut is taken or no source was found, else "Watching N session(s)" (sessions that have not ended), with an orange or green dot; clicking it MUST open Setup.
- **FR-006**: The pages MUST hold:
  - **General**: launch at login; alerts (see 006); the two shortcuts and "Use the quick switcher" (see [007-quick-switcher](../007-quick-switcher/spec.md)); session rows, "Show what waiting sessions ask" and "Show how long sessions waited on you" (see [001-session-tracking](../001-session-tracking/spec.md)); a note that the project is independent and not affiliated with Anthropic or OpenAI, with a link to the project page.
  - **Panel**: see [002-panel-and-pill](../002-panel-and-pill/spec.md).
  - **Menu bar**: see [003-menu-bar-icon](../003-menu-bar-icon/spec.md).
  - **Usage**: see [004-plan-limits](../004-plan-limits/spec.md), [005-token-usage](../005-token-usage/spec.md), 006 and [008-codex](../008-codex/spec.md).
- **FR-007**: Every change in the window MUST take effect at once in the panel, menu bar, quick switcher and collector, and MUST be saved.

**Setup page**

- **FR-008**: Setup MUST say "Agent Pulse reads session files on this Mac. Nothing leaves it. This page updates by itself." and MUST update itself when results change.
- **FR-009**: Setup MUST list four sources as "Found" or "Not used", with the number of sessions from that source that need input, run or have finished ("· N active now"):
  - Claude Code in Terminal and iTerm: found when `~/.claude/projects` exists.
  - Claude desktop app: found when `~/Library/Application Support/Claude/claude-code-sessions` exists.
  - VS Code extension: found when `~/.vscode/extensions` contains a folder whose name starts with `anthropic.claude-code`.
  - Codex: found when the folder in `CODEX_HOME`, or `~/.codex`, exists.
- **FR-010**: Setup MUST list the permission checks "Automation · Terminal", "Automation · iTerm" (only when `iTerm.app` is in `/Applications` or `~/Applications`) and "Notifications".
- **FR-011**: The Automation test MUST first check that the app (Terminal or iTerm2) is running, and report "not running" if not. Otherwise it MUST ask the app for its window count, which needs the same Automation permission as bringing a tab forward, and wait up to 120 seconds for macOS's prompt to be answered. Success MUST be "ok". A refusal (error -1743, "not allowed" or "Not authorized") MUST be "denied". Anything else MUST be "failed".
- **FR-012**: The Notifications test MUST post "Notifications work. You'll see one like this when a session needs you." and ask the user whether it arrived. Yes MUST record "ok". No MUST record "denied" and open the Notifications pane of System Settings. Where notifications are not supported the result MUST be "failed".
- **FR-013**: A refused check MUST offer "Open System Settings", which opens the Automation or Notifications privacy pane. Every check not yet working MUST offer "Test" (or "Send a test", or "Test again" after a result).
- **FR-014**: Check results other than the pending "sent" MUST be saved and shown again after a restart.
- **FR-015**: Setup MUST show both shortcuts as keycaps with "Works" or "Taken" (whether they could be registered, see 007), "Launch at login", and "Welcome guide · Show again".
- **FR-016**: Setup's banner MUST be orange with the first that applies: "No Claude Code or Codex sessions found yet", "N check(s) left", "A shortcut needs new keys"; otherwise green "Everything's ready".
- **FR-017**: The menu-bar menu's "Finish setup" count (see 003) MUST be the number of refused checks, plus the number of taken shortcuts, plus one when neither Claude Code nor Codex was found.

**Welcome guide**

- **FR-018**: At launch, while the guide was never finished, the system MUST open the settings window with the guide. The guide MUST have four steps:
  1. Welcome, with the legend `!` needs input, `▶` running, `✓` finished, and the sources found.
  2. The permission checks.
  3. A choice of panel theme and of menu-bar icon among Crab, Octopus, Limit rings and Text only.
  4. The two shortcuts and launch at login.

  It MUST offer Skip on step 1, Back on the other steps, and Get started, Continue and "Start using Agent Pulse" to move on.
- **FR-019**: Skip, Esc or "Start using Agent Pulse" MUST close the guide and record it as finished; closing the window MUST NOT.

**Launch at login**

- **FR-020**: "Launch at login" (default off) MUST register or remove the app as a macOS login item, only in the packaged app. Elsewhere the switch MUST be disabled with "Works in the installed app only". At every launch, the login item MUST be made to match the setting.

**Persistence**

- **FR-021**: The system MUST keep settings, the panel position, setup results, the welcome flag and the remembered limit warnings in one file, `~/Library/Application Support/agent-pulse/settings.json`, written in full after every change. When loading it MUST:
  - use the default for every missing setting, and merge `features` and `quietHours` key by key;
  - replace an unknown `trayText` with `counts`;
  - read `usageProviders` stored as `"claude"` or `"codex"` as only that provider on, and complete a partial object with defaults;
  - clamp `compactScale` to 0.6–1.8, or use 1 when it is not a number;
  - clamp `hoverDelayMs` to 0–1000, or use 300 when it is not a number;
  - when `limitsCheckMinutes` is absent, take a legacy `limitsRefreshMinutes` if it is a positive number other than 5, otherwise 0 (automatic); drop `limitsRefreshMinutes`; use 0 for a negative or non-numeric value;
  - keep only string entries in the remembered limit warnings.

  When a limit warning is remembered, the list MUST be cut to its latest 60 entries (see 006).
- **FR-022**: The data folder MUST NOT be touched by installing, updating or uninstalling the app (see [010-install-and-update](../010-install-and-update/spec.md)).

### Key Entities

- **Stored file**: settings, panel position, setup state, remembered limit warnings. See [data-model.md](./data-model.md).
- **Settings**: every user option with its default; each feature's spec owns the meaning of its own options.
- **Setup state**: the saved result of each permission check and whether the welcome guide was finished.
- **Setup status**: computed on demand, never stored. It holds the sources found, the checks with their current state (including a pending "sent"), whether each shortcut registered, whether launch at login is available, and whether the guide was finished.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A setting changed in the window is visible in the panel or menu bar immediately, without a restart, and is still in effect after quitting and relaunching.
- **SC-002**: With the settings window closed, the app has no settings window and no Dock icon, so the window costs no memory or CPU.
- **SC-003**: A `settings.json` from any earlier version loads without an error, keeping every value that is still allowed.
- **SC-004**: A new user goes from first launch to a tested setup (sources seen, permissions tested, a look picked) in four steps, without opening any documentation.
- **SC-005**: Each permission problem shows on Setup with a one-click way to the right System Settings pane.
- **SC-006**: Settings survive `yarn install-app` and `yarn update`, because they live outside the app bundle.

## Assumptions

- The Setup page only shows whether shortcuts registered; recording and conflict detection belong to 007.
- The meaning of `limitsCheckMinutes` belongs to 004; this feature owns only its migration from the older setting.
- macOS gives no API to read Automation or notification permission without prompting, so tests are explicit and the user confirms notification delivery.
- Fragile sources (constitution IV):
  - Source detection relies on folders the tools create but do not document as stable: `~/.claude/projects`, `~/Library/Application Support/Claude/claude-code-sessions`, extension folders named `anthropic.claude-code*` in `~/.vscode/extensions`, and `~/.codex` or `CODEX_HOME`.
  - Refused Automation is recognised by AppleScript error -1743 or the text "not allowed" or "Not authorized".
  - The System Settings panes open through `x-apple.systempreferences:` URLs (`com.apple.preference.security?Privacy_Automation`, `com.apple.Notifications-Settings.extension`).
  - The process names `Terminal` and `iTerm2` are what `pgrep` looks for.
