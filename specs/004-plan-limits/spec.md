# Feature Specification: Claude Plan Limits

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Show how much of my Claude plan's 5-hour and weekly limits I've used and when they reset, without me running /usage by hand, and tell me if I'm on pace to run out before the reset."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my plan limits at a glance (Priority: P1)

A person who works with Claude Code all day wants to know how much of the 5-hour session limit and the weekly limit is used, and when each resets, without typing `/usage` in a session. Agent Pulse reads the limits in the background with Claude Code's own sign-in and shows them in the pill, the panel and the strip.

**Why this priority**: Running out of a limit in the middle of work is the costliest surprise the app can prevent; the limits are the second thing the app exists to show, after the sessions themselves.

**Independent Test**: With Claude Code installed and signed in to a Claude plan, start the app with no sessions running. Within about a minute the panel shows a Session and a Week bar with a percentage and a reset time that match what `/usage` shows in a terminal.

**Acceptance Scenarios**:

1. **Given** Claude Code is signed in to a plan, **When** the app starts, **Then** it reads the limits right away and shows the 5-hour and weekly bars with their percent used and time until reset.
2. **Given** the panel is at rest as a pill and only Claude usage is on, **When** the limits are known, **Then** the pill shows two gauges, 5-hour and 7-day, coloured neutral below 60 %, amber from 60 % and red from 85 %.
3. **Given** a reset is less than an hour away, **When** the bars are shown, **Then** the reset reads like "42m"; less than a day away like "2h 22m"; further away like "Sat 08:00".
4. **Given** `/usage` also lists separate weekly bars per model, **When** the screen is read, **Then** those are recorded but not shown; only the session and all-models weekly bars are displayed.
5. **Given** the probe folder is a fresh, untrusted folder, **When** Claude Code asks whether to trust it, **Then** the probe answers "Yes" for that folder only and carries on to `/usage`.

---

### User Story 2 - Fresh numbers without a heavy background cost (Priority: P1)

The person wants the numbers to move while they work, and the app to stay idle while nothing runs. Checks come more often while Claude sessions are working and less often when nothing runs, and a limit that has just reset is read again so its bar drops right away.

**Why this priority**: Each check starts a real `claude` process. Checking often all day would cost CPU and battery (constitution II); checking rarely would show stale numbers while they matter.

**Independent Test**: Leave the app idle and watch the probe process appear at most every 20 minutes; start a Claude session and see checks come within 4 minutes, then every minute while it keeps working.

**Acceptance Scenarios**:

1. **Given** automatic checks (the default), **When** a Claude session works through several checks in a row, **Then** the wait between checks shrinks one step per check along 5 → 4 → 3 → 2 → 1 minutes and stays at 1 minute.
2. **Given** automatic checks and nothing running, **When** checks keep finding no activity, **Then** the wait grows one step per check along 1, 2, 3, 4, 5, 10, 20 minutes and stays at 20 minutes.
3. **Given** the waits have grown to 20 minutes, **When** a Claude session starts working, **Then** the next check comes no later than 4 minutes after the previous one.
4. **Given** a limit's reset time has passed since the last check, **When** the next 15-second schedule tick runs, **Then** the limits are read again whatever the wait.
5. **Given** the person picked a fixed interval in Settings › Usage, **When** sessions run, **Then** checks come at that interval; **when** nothing runs, **then** they come every 20 minutes or at the chosen interval, whichever is longer.
6. **Given** the person clicks "Check now" (Settings › Usage) or "Refresh limits now" (menu), **When** a check is already running, **Then** another check runs as soon as it ends.

---

### User Story 3 - Know when I'm on pace to run out (Priority: P2)

The person wants to know before it happens that, at the current pace, a limit will run out before it resets, and how fast they can keep going.

**Why this priority**: The bars say where use stands; the forecast says whether to slow down. It builds on Story 1.

**Independent Test**: With a 5-hour window 40 % used one hour in, the panel shows "runs out" with a clock time 1.5 hours from now; with a weekly window 40 % used four days in, it shows "~70% at reset".

**Acceptance Scenarios**:

1. **Given** the pace forecast is on (default), **When** the current pace reaches 100 % before the reset, **Then** the bar shows "runs out HH:MM" (or "Thu 11:40" on another day) in the warning style, and its tooltip says the highest average use per hour that still lasts until the reset.
2. **Given** the pace stays under 100 % at the reset, **When** the bar is shown, **Then** it shows "~N% at reset" in muted text.
3. **Given** less than 1 % of the window has passed, or the reset time is unknown, **When** the bar is shown, **Then** no forecast is shown.
4. **Given** the strip (compact bars), **When** a limit is forecast to run out, **Then** a ⚠ follows its percentage.
5. **Given** the person switches "Limit pace forecast" off in Settings › Usage, **When** bars are shown, **Then** no forecast text appears anywhere.

---

### User Story 4 - Recover when Claude Code is signed out (Priority: P2)

When Claude Code's sign-in has expired, `/usage` shows no plan limits. Instead of empty bars or a timeout, the person sees that Claude Code is signed out and gets one button that fixes it.

**Why this priority**: Without it the limits silently vanish and the person cannot tell why.

**Independent Test**: With Claude Code signed out (sign-in expired or logged out), trigger a check, and see "Claude Code is signed out" with a Sign in button within about 15 seconds of the `/usage` screen appearing; click it, sign in in Terminal, and see the bars return without another click.

**Acceptance Scenarios**:

1. **Given** Claude Code is signed out, **When** a check runs, **Then** the panel shows "Claude Code is signed out" (strip: "Signed out") and a "Sign in…" button in place of the bars, Settings › Usage says so with an "Open Terminal to sign in…" button, and the menu offers "Sign in to Claude Code to see its limits…" (menu layout: see 003-menu-bar-icon).
2. **Given** the person clicks a sign-in button, **When** Terminal opens and `claude auth login` succeeds, **Then** the limits are read again within a few seconds, without waiting for the next scheduled check.
3. **Given** Terminal cannot be opened, **When** the person clicks a sign-in button, **Then** a dialog tells them to run `claude auth login` in a terminal.

---

### User Story 5 - Choose how often limits are checked (Priority: P3)

Someone who prefers predictable checks can pick a fixed interval instead of automatic checks, and see when the limits were last read.

**Why this priority**: The automatic default suits most people (constitution I); this is an option for those who differ.

**Independent Test**: In Settings › Usage, choose "Every 15 minutes" under Check limits; the hint shows "Last checked HH:MM", and checks follow the fixed rule from Story 2.

**Acceptance Scenarios**:

1. **Given** Settings › Usage, **When** the person opens the "Check limits" list, **Then** it offers Automatically, Every 2, 5, 15 and 30 minutes; an interval set some other way (in `settings.json`) is listed as "Every N minutes".
2. **Given** an install from before automatic checks existed that had the old 5-minute default, **When** the app starts, **Then** it switches to automatic checks; any other interval picked on purpose is kept.
3. **Given** both usage providers are off (see 008-codex), **When** Settings › Usage is shown, **Then** "Check now" is disabled.

### Edge Cases

- `claude` is not found in `~/.local/bin`, `~/.claude/local`, `/opt/homebrew/bin`, `/usr/local/bin` or on the login shell's `PATH`: the check reports "claude CLI not found".
- The trust prompt pre-selects "No": the probe moves the marker down and waits for the redraw, at most 3 times, then reports that it could not select "Yes". A prompt still open at the timeout reports "timed out at the folder trust prompt"; `claude` quitting at the prompt reports "folder trust prompt was declined".
- The welcome prompt is not recognised: `/usage` is typed anyway 7 seconds after start, unless the trust prompt is still open.
- `/usage` shows only the session's cost ("Total cost:" or "Estimated cost:") and no plan bars: the probe waits 4 seconds for bars to arrive, then asks `claude auth status`; signed out is reported as such, otherwise "/usage shows no plan limits: is Claude Code signed in to a Claude plan?".
- Nothing usable within 30 seconds: the check stops with "timed out reading /usage" and the whole process group is ended.
- A check fails after an earlier one succeeded: the last good numbers stay on screen with their old "Last checked" time, and the error shows as a tooltip ("Last refresh failed: …") and in the menu's refresh item. Only a sign-out clears the numbers.
- A redraw of the screen leaves older percentages in the output: the last rendering wins.
- The bar draws an elapsed-time marker (`┃`) between the label and the percentage, and the reset line ends with "· 1h 53m of 5h" or "· day 6 of 7": both are tolerated.
- During a promotion a badge follows the label ("Current session · 2x", "Current week (all models) · Up to 2x"): the bars are read as usual.
- Only per-model bars can be read, neither the session nor the all-models weekly bar: the check fails with an error and the last good numbers stay. One main bar without the other is shown on its own.
- A number that follows other words after the label (for example "Refreshing 2 items… 13% used") is not taken as a percentage.
- A reset date in January seen in late December belongs to next year; a clock time already past today means tomorrow.
- A reset text without a recognisable time keeps the text, shows it without its time-zone suffix, and gets no forecast and no reset-triggered re-check.
- The probe's own session must never appear in the session list.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST read Claude plan limits by running the person's own `claude` CLI in a hidden 160×60 pseudo-terminal, typing `/usage` and reading the screen, using Claude Code's existing sign-in; it MUST NOT read credentials, spend model tokens or write a transcript.
- **FR-002**: The probe MUST run in its own empty folder, `~/Library/Application Support/agent-pulse/probe`, with no MCP servers, all hooks disabled, the default permission mode and the environment variable `AGENT_PULSE_PROBE=1`; sessions running in that folder MUST be hidden from every session list.
- **FR-003**: System MUST answer the folder trust prompt (current "I trust this folder" and older "trust the files in this folder" wording) by reading which option the `❯` marker is on, pressing Enter only on "Yes", otherwise pressing Down and waiting up to 1.8 seconds for the redraw, at most 3 times.
- **FR-004**: System MUST type `/usage` once the welcome screen is recognised (or after 7 seconds without it, unless the trust prompt is still open), and finish as soon as both the session and the all-models weekly bar are read.
- **FR-005**: System MUST extract from the screen each bar's percent used (capped at 100), its reset text and the reset time as a moment in time, honouring the time zone named in the reset text (else the Mac's zone) and choosing the next occurrence after now.
- **FR-006**: System MUST record per-model weekly bars separately and MUST NOT mix them into the session or all-models weekly figures; they are not displayed.
- **FR-007**: System MUST stop a probe after 30 seconds at most, end the whole process group (SIGTERM, then SIGKILL 2 seconds later) and report a specific error for each failure: CLI not found, trust prompt declined, trust prompt not answered, timed out, exited early, no plan limits, signed out.
- **FR-008**: When `/usage` shows no plan bars, System MUST ask `claude auth status` (10-second timeout) and, if it reports `loggedIn: false`, mark the limits as signed out.
- **FR-009**: After a failed check, System MUST keep showing the last good numbers with the error attached; a signed-out result MUST replace them.
- **FR-010**: With automatic checks (default `limitsCheckMinutes = 0`), the wait between checks MUST follow the steps 1, 2, 3, 4, 5, 10, 20 minutes, moving one step down after a period in which a Claude session was running (capped at the 4-minute step) and one step up after a period with none; the first check runs at startup and counts as the 5-minute step.
- **FR-011**: A Claude session counts as running for scheduling only while it is working on a turn; a session that only waits on background tasks does not count (see 011-background-tasks).
- **FR-012**: With a fixed interval, System MUST check at that interval while a Claude session ran since the last check, and otherwise every 20 minutes or at the interval, whichever is longer.
- **FR-013**: System MUST look every 15 seconds whether a check is due, treat a check due within 5 seconds as due, and also check when any limit's reset time has passed since the last check.
- **FR-014**: "Check now", "Refresh limits now" and a completed sign-in MUST check right away, and a request made during a check MUST run one more check when it ends.
- **FR-015**: System MUST show the session and weekly limits as bars with percent and time to reset in the vertical panel ("Session", "Week") and the strip ("5h", "wk"), and as two gauges ("5h", "7d") in the pill when only Claude usage is on; how gauges combine with Codex is defined in 008-codex.
- **FR-016**: Bars and gauges MUST use three levels: neutral below 60 %, amber from 60 %, red from 85 %.
- **FR-017**: Time to reset MUST read "Nm" under an hour, "Hh MMm" under a day, and weekday plus 24-hour time beyond; with no parsed time, the reset text without its zone.
- **FR-018**: The pace forecast MUST divide use so far by the time elapsed in the window (5 hours or 7 days), extrapolate to the reset, and report the run-out time if it falls before the reset, the projected percent at the reset, and the highest average use per hour that lasts until the reset; it MUST give no forecast when the reset is unknown or past, or less than 1 % of the window has elapsed.
- **FR-019**: The forecast MUST be shown under each bar in the panel and Settings › Usage ("runs out Thu 11:40" / "~84% at reset", and "At this pace it runs out …" / "At this pace: about N% at the reset"), as ⚠ in the strip, and MUST be switchable off with "Limit pace forecast" (on by default).
- **FR-020**: When signed out, System MUST show the signed-out message and a sign-in button in the panel, strip and Settings › Usage, and a sign-in item in the menu.
- **FR-021**: Sign-in MUST open Terminal running `claude auth login` without needing the Automation permission, MUST read the limits again as soon as the sign-in succeeds (checked every 3 seconds for up to 15 minutes), and MUST tell the person to run `claude auth login` themselves if Terminal cannot be opened.
- **FR-022**: Settings › Usage MUST offer "Check limits" (Automatically, Every 2, 5, 15, 30 minutes, plus any other stored value), show "Last checked HH:MM" from the last successful read, and offer "Check now", disabled when no usage provider is on.
- **FR-023**: On load, a stored interval from before automatic checks existed MUST become automatic if it was the old 5-minute default and be kept otherwise; a missing, negative or non-numeric value MUST become automatic.
- **FR-024**: When Claude usage is switched off (see 008-codex), System MUST NOT start the probe at all and MUST NOT show Claude limits.

### Key Entities

- **Limit window**: one bar of the `/usage` screen: percent used (0–100), reset text as shown, reset moment (or unknown).
- **Limits**: the session window, the all-models weekly window, per-model weekly windows, when they were read, the last error and whether Claude Code is signed out.
- **Probe track**: per provider, when limits were last read, whether that provider's sessions ran since, the reset moments last read, and the current step of the automatic schedule.
- **Forecast**: run-out moment (if before the reset), projected percent at the reset, safe average use per hour.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With Claude Code signed in, limits appear within 30 seconds of the app starting; otherwise a specific error is shown within about 40 seconds (30-second timeout plus up to 10 seconds for `claude auth status`).
- **SC-002**: While a Claude session keeps working, the shown limits are never more than about 75 seconds plus one probe's run time old once the schedule has stepped down (1-minute step, looked at on a 15-second tick), and the first check after a quiet spell comes about 4 minutes after the previous one at most.
- **SC-003**: With nothing running and automatic checks, the probe runs at most 3 times an hour once the schedule has backed off to 20 minutes, plus one re-read after each limit reset.
- **SC-004**: Use made on other devices or the web shows within 20 minutes plus one 15-second tick under automatic checks or any fixed interval up to 20 minutes.
- **SC-005**: A limit whose reset time has passed is re-read within 15 seconds of the reset plus the probe's run time.
- **SC-006**: A signed-out Claude Code is reported within about 15 seconds of `/usage` appearing (4-second wait + up to 10 seconds for `claude auth status`), instead of after the 30-second timeout.
- **SC-007**: The probe never appears as a session in the panel, the switcher or the menu, and leaves no transcript and no model-token spend.

## Assumptions

- Claude Code is installed and signed in to a Claude plan (Pro, Max or Team); API-key billing has no plan limits to show.
- The 5-hour and 7-day window lengths are fixed and used for the forecast; the pace within a window is assumed linear.
- Codex limits, provider switches and the one-gauge-per-provider pill are specified in 008-codex; the tray menu's limit lines in 003-menu-bar-icon; limit warnings in 006-alerts; "this week" token totals use the weekly reset from here (see 005-token-usage).
- The probe track lives in memory: after a restart the first check runs at once.
- Fragile sources (undocumented, may change with any Claude Code update):
  - The `/usage` screen layout: labels "Current session", "Current week (all models)", "Current week (<model>)", "NN% used", "Resets <text>", the `┃` elapsed marker inside bars (2.1.341), the "· 2x" / "· Up to 2x" promotion badge after a label (2.1.354) and the "· … of 5h" / "· day N of 7" suffix.
  - Reset text formats: "1:30am (America/New_York)", "Nov 1 at 8am (America/New_York)", "Nov 1, 8:00am".
  - The no-plan screen's cost line: "Total cost:" and, from 2.1.341, "Estimated cost:".
  - The folder trust prompt's wording and its `❯` selection marker, including repaints that move only the marker (2.1.317).
  - Welcome-screen hints used to know when to type: "for shortcuts", "? for", "bypass", `Try "`.
  - `claude auth status` printing JSON with `loggedIn` (and exiting 1 when signed out), and `claude auth login`.
  - CLI flags `--permission-mode default`, `--strict-mcp-config` and `--settings '{"disableAllHooks":true}'`.
  - Install locations of the `claude` binary.
