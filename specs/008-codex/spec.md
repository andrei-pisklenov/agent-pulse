# Feature Specification: Codex Tasks, Limits and Usage

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-10

**Status**: Implemented

**Input**: User description: "I also use Codex. Show my running Codex Desktop chats next to my Claude sessions, let me click one to open it, and show my Codex plan limits and token totals beside Claude's. Let me switch each provider's usage on or off."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See running Codex Desktop chats (Priority: P1)

A person who works in Codex Desktop as well as Claude Code sees every Codex chat that is working
right now in the same session list, under **Running**, marked as Codex. This includes chats an agent
created or forked. A chat drops off the list when its turn ends, or when it has shown no activity for
30 minutes (a turn left behind by a crash or a force-quit). Clicking a Codex row opens that chat in
Codex.

**Why this priority**: The panel's job is to show what every agent is doing. Without this, Codex work
is invisible and the "is anything still running?" question has no complete answer.

**Independent Test**: Start a turn in Codex Desktop, watch the row appear under Running within about
2 seconds with the chat's name and a "Codex" tag, click it, and check that Codex comes to the front on
that chat. Let the turn finish and check that the row disappears.

**Acceptance Scenarios**:

1. **Given** a Codex Desktop chat with a turn in progress, **When** the panel refreshes, **Then** the chat is listed under Running with its name (or title), its project folder and a Codex tag.
2. **Given** a chat that an agent created or forked, **When** its turn is in progress, **Then** it is listed like any user chat.
3. **Given** a Codex subagent thread, an internal thread (for example a review or onboarding thread) or a thread attached to a parent, **When** it runs, **Then** it is not listed.
4. **Given** a chat whose latest turn has finished, **When** an older turn of the same chat is still recorded as unfinished, **Then** the chat is not listed.
5. **Given** an unfinished turn whose chat has had no activity for more than 30 minutes, **When** the panel refreshes, **Then** the chat is not listed.
6. **Given** an archived chat, **When** it has an unfinished turn, **Then** it is not listed.
7. **Given** a Codex row, **When** the user clicks it in the panel, strip, menu or quick switcher, **Then** Codex opens on that chat.

---

### User Story 2 - See Codex plan limits and token totals next to Claude's (Priority: P2)

When a Codex CLI is installed and signed in, Agent Pulse shows the Codex plan limit windows (for
example 5 hours and a week) with their use and reset times, beside Claude's, labelled per provider.
At rest the pill shows one limit per provider when both are on: the 5-hour window if it has data,
otherwise the other window, labelled with its real length. Hovering opens the panel with both
providers' limits and the Codex account token totals for today and the last 7 days.

**Why this priority**: Limits decide whether the user can keep working. Someone on both plans needs
both at a glance, without mixing them up.

**Independent Test**: With Codex Desktop or the Codex CLI signed in, wait for a limits check (or
choose **Refresh limits now** in the menu-bar menu), then check that the pill shows a "Claude" and a
"Codex" gauge, and that the open panel shows a Claude card and a Codex card with bars, percentages and
reset times, plus a "Codex account" totals line.

**Acceptance Scenarios**:

1. **Given** both providers are on and both have limits, **When** the pill is at rest, **Then** it shows exactly one Claude gauge and one Codex gauge, each with the provider name and the window length (for example "5h" or "7d").
2. **Given** Codex reports no 5-hour window, **When** the pill shows the Codex gauge, **Then** it uses the shortest window Codex reports and labels it with that window's length.
3. **Given** Codex is the only provider on and no Codex data has arrived, **When** the pill is at rest, **Then** it shows one Codex gauge with "–", and the panel says "Codex limits unavailable".
4. **Given** the Codex CLI cannot be found, **When** Claude is also on, **Then** the pill, panel and strip show only Claude's limits.
5. **Given** Codex reported daily token totals, **When** the panel is open, **Then** a "Codex account" line shows today's total and the total of the last 7 days (UTC dates); with no daily data it says "Token data unavailable".
6. **Given** Codex sessions run, **When** limits are checked automatically, **Then** Codex limits are checked on the same adaptive schedule as Claude's, driven by Codex activity (see 004-plan-limits).

---

### User Story 3 - Choose which providers' usage to show (Priority: P3)

In **Settings › Usage** the user switches **Claude** and **Codex** usage on or off, in any mix,
including neither. A provider that is off has its limits and token figures hidden everywhere, and its
limits are never checked. Switching a provider back on checks its limits right away. The session list
always shows every session, whatever the switches say.

**Why this priority**: Not everyone uses both, and a provider that isn't used should cost nothing.

**Independent Test**: Switch Codex off and check that the Codex card, pill gauge, totals line and
menu lines disappear and that no `codex app-server` process starts on the next checks; switch it back
on and check that Codex limits appear within a few seconds. Switch both off and check that the pill
has no gauges and Codex rows are still listed.

**Acceptance Scenarios**:

1. **Given** both providers are on, **When** the user switches Codex off, **Then** Codex limits, Codex token totals and Codex limit warnings disappear, and Codex limits are no longer checked.
2. **Given** Codex is off, **When** the user switches it on, **Then** Codex limits are checked immediately rather than at the next scheduled check.
3. **Given** Claude is off, **When** the panel is open, **Then** no Claude limits, Claude token totals, per-session token counts or waiting-time totals are shown, and the `/usage` probe does not run.
4. **Given** both providers are off, **When** the pill is at rest, **Then** it shows no gauges, the **Refresh limits** menu item and the **Check now** button are disabled, and sessions are still listed.
5. **Given** settings saved by an older version with a single "Claude only / Codex only / Both" choice, **When** the app starts, **Then** that choice is carried over to the two switches.

---

### Edge Cases

- **No Codex data folder, or databases missing, locked or of an unknown shape**: no Codex rows are listed and Claude sessions keep updating; nothing is shown as an error.
- **Codex rows never need input or finish**: a Codex chat is shown only as running; when its turn ends it leaves the list. It never shows under Needs input or Finished, so it never raises a waiting alert, a finish sound or a snooze button.
- **Several numbered database files**: only the highest-numbered state and history databases are read.
- **A chat with no name or title**: it is shown under its project folder name, or "Codex task" when there is none. Long titles are cut to 120 characters, with runs of whitespace collapsed.
- **Codex CLI not on the app's PATH** (Agent Pulse is started from the Dock or at login, not from a shell): the CLI is looked for in common install folders, inside the ChatGPT app, and finally on the login shell's PATH.
- **The Codex CLI hangs or floods output**: the exchange is abandoned after 12 seconds, or when a single reply line grows past 2,000,000 characters, and its whole process group is stopped.
- **The CLI answers the limits request with an error, or with no usable window**: the Codex limits read "Codex limits unavailable"; token totals can still arrive from the separate usage request.
- **A failed Codex check replaces the previous Codex numbers** (unlike Claude, whose last good limits are kept while a check fails; see 004-plan-limits). A missing CLI removes Codex usage from the panel until the next successful check.
- **Model- or feature-specific Codex quotas**: only the main Codex quota is shown; other buckets are ignored.
- **Bad values from the CLI**: percentages are rounded and kept within 0–100; windows with a missing or non-positive length or a non-numeric percentage are skipped; implausible reset times are dropped (the bar shows no reset time); daily totals with a malformed date or a negative or fractional count are skipped.
- **Codex on, Claude on, no Codex CLI installed**: the Settings › Usage Codex card keeps saying "Reading the limits…", because no Codex data ever arrives.
- **A provider switched off while a check runs**: that check finishes, but its result stays hidden.

## Requirements *(mandatory)*

### Functional Requirements

**Codex Desktop tasks**

- **FR-001**: The system MUST list every Codex Desktop chat whose latest turn is in progress and not completed, as a running session tagged "Codex".
- **FR-002**: The system MUST include chats started by the user, chats created or forked by an agent, and chats with no recorded origin; it MUST exclude subagent threads, other internal thread kinds, threads attached to a parent thread, archived chats, and threads not created by Codex Desktop.
- **FR-003**: The system MUST decide whether a chat is running from its latest turn only, so an older unfinished turn cannot keep a chat listed.
- **FR-004**: The system MUST drop a chat whose last recorded activity is more than 30 minutes (1,800 seconds) old, even if its turn is still marked in progress.
- **FR-005**: The system MUST refresh the Codex task list as often as the Claude session list (every 1.5 seconds) and merge both into one list, sorted by the same rules (see 001-session-tracking).
- **FR-006**: Each Codex row MUST show the chat's name, else its title, else the project folder name, else "Codex task", trimmed to 120 characters; its project folder; its model when known; and its age from the start of the current turn.
- **FR-007**: The system MUST read Codex data read-only and MUST NOT let a missing, locked or changed Codex database interrupt Claude session tracking.
- **FR-008**: Clicking a Codex row anywhere it appears MUST open that chat in Codex.
- **FR-009**: The Codex task list MUST be shown whatever the usage-provider switches say.

**Codex limits and token totals**

- **FR-010**: The system MUST read Codex plan limits and account daily token totals through the Codex CLI installed on the Mac, using that CLI's existing sign-in, without starting a login or a model turn and without reading Codex credentials.
- **FR-011**: The system MUST look for the Codex CLI on the app's PATH, then in `~/.local/bin`, `/opt/homebrew/bin`, `/usr/local/bin` and the CLI bundled in the ChatGPT app, and finally on the login shell's PATH (waiting at most 5 seconds for the shell). With no CLI found, Codex usage MUST be absent rather than an error.
- **FR-012**: The system MUST show only the main Codex quota, as up to two windows identified by their length in minutes, each with a 0–100 percentage and a reset time when one is given.
- **FR-013**: The system MUST keep at most the 31 newest daily token totals reported by Codex, one per date.
- **FR-014**: A Codex check MUST abandon the exchange with the CLI after 12 seconds (the CLI lookup before it adds at most 5 seconds for the login shell), and MUST stop the CLI and every process it started when the exchange ends, forcibly 1 second later if needed.
- **FR-015**: Codex limits MUST be checked on the same schedule rules as Claude's (adaptive steps or the chosen fixed interval, plus right after a limit resets), with Codex Desktop tasks, not Claude sessions, counting as activity (see 004-plan-limits).
- **FR-016**: **Refresh limits now** in the menu-bar menu and **Check now** in Settings › Usage MUST check every provider that is on, immediately.

**Display**

- **FR-017**: When both providers are on and Codex data is present, the pill (vertical or horizontal) MUST show exactly one gauge per provider, each labelled with the provider name and window length: for Claude the 5-hour window if it has data, else the weekly one; for Codex the 5-hour window if reported, else the shortest reported window.
- **FR-018**: When Codex is the only provider on, the pill MUST show every reported Codex window, or one "–" gauge when there is no Codex data yet; when Claude is the only provider on, it MUST show Claude's 5-hour and weekly gauges; when neither is on, it MUST show none.
- **FR-019**: The open panel and the strip MUST show Codex limits in their own Codex section next to a Claude section, with bars, percentages and reset times; a weekly (10,080-minute) window is labelled "Week" and other windows by their length ("5h", "1d", "90m").
- **FR-020**: The open panel MUST show a "Codex account" line with today's Codex token total and the sum of the last 7 days, using UTC dates, or "Token data unavailable" when Codex sent no daily totals; Claude's totals line is then labelled "Claude today".
- **FR-021**: The menu-bar menu MUST list each Codex limit window with its percentage and reset time, and the Codex error when limits are unavailable; when the menu-bar text shows limits, it MUST show one percentage per visible provider, prefixed with the provider name when both are shown (see 003-menu-bar-icon).
- **FR-022**: Codex limit windows MUST take part in limit warnings like Claude's, named "Codex weekly limit" or "Codex <length> limit" (see 006-alerts).
- **FR-023**: Codex daily totals MUST be charted on their own on the Usage page and never added to Claude's (see 005-token-usage).

**Usage providers**

- **FR-024**: Users MUST be able to switch Claude usage and Codex usage on or off independently in Settings › Usage; both MUST be on by default.
- **FR-025**: A provider that is off MUST have its limits, token figures, limit warnings and menu lines hidden, and its limits MUST NOT be checked; for Codex this also means the Codex CLI is not started at all.
- **FR-026**: Switching a provider from off to on MUST check limits immediately.
- **FR-027**: The switches MUST be remembered across restarts, and a stored single choice from older versions ("claude", "codex" or "both") MUST be read as the matching pair of switches.

### Key Entities

- **Codex task**: a running Codex Desktop chat shown as a session: thread id (prefixed `codex:`), title, project folder, model, start of the current turn. Always "running".
- **Codex limit window**: one window of the main Codex quota: length in minutes, percent used (0–100), reset time or none.
- **Codex usage**: the Codex limit windows, up to 31 daily account token totals (date, tokens), and an error text when limits are unavailable.
- **Usage providers**: two on/off switches, Claude and Codex, stored with the settings.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Codex Desktop turn that starts appears in the panel within 2 seconds, and disappears within 2 seconds of the turn completing.
- **SC-002**: A Codex turn left unfinished by a crash leaves the list no more than 30 minutes after its chat's last activity.
- **SC-003**: Clicking a Codex row brings Codex to the front on that chat in one click.
- **SC-004**: With both providers on, the resting pill always shows exactly two gauges once Codex data has arrived, one per provider, each named.
- **SC-005**: A Codex check never takes longer than 18 seconds in all (at most 5 s to find the CLI, at most 12 s of exchange, 1 s until a forced stop) and leaves no Codex process behind.
- **SC-006**: With Codex switched off, no Codex CLI process is started by Agent Pulse; switching it on shows Codex limits within one check (normally a few seconds).
- **SC-007**: A missing or broken Codex install never delays or stops Claude session updates.

## Assumptions

- Only Codex Desktop chats are tracked as tasks; Codex CLI sessions in a terminal and IDE sessions are out of scope.
- Codex chats are shown only while a turn runs. Codex Desktop does not expose a "waiting for you" state that Agent Pulse reads, so there is no needs-input or finished state for Codex.
- The Codex CLI contacts OpenAI to read account limits and token totals; those totals cover the whole account, including other devices. Agent Pulse sends no conversation content and reads no Codex credentials.
- Codex daily totals include cached input and are dated in UTC, so they are not comparable with Claude's local counts and are never added to them.
- The Codex data folder is `$CODEX_HOME` when set, otherwise `~/.codex`.
- Turning Claude usage off hides Claude limits and token figures and stops the `/usage` probe; Claude transcripts are still read locally, because session tracking and background-task detection need them (see 001-session-tracking, 005-token-usage, 011-background-tasks).
- **Fragile sources** (undocumented, may change with any Codex update):
  - The file names `state_<N>.sqlite` and `thread_history_<N>.sqlite` in the Codex data folder, with the highest `<N>` being current.
  - The `threads` table columns `id`, `cwd`, `name`, `title`, `model`, `updated_at`, `archived`, `originator` (value `Codex Desktop`), `thread_source` (values `user`, `agent_created_thread`, `agent_forked_thread`), `source` (contains `subagent` for subagents) and `attached_thread_parent_id`.
  - The `thread_turns` table columns `thread_id`, `started_at`, `status` (value `inProgress`), `completed_at` and `rollout_ordinal`.
  - The `codex://threads/<id>` link that opens a chat in Codex.
  - The `codex app-server` stdio protocol: `initialize`, `account/rateLimits/read` (fields `rateLimitsByLimitId.codex` or `rateLimits` with `limitId`, `primary`/`secondary` windows with `windowDurationMins`, `usedPercent`, `resetsAt` in seconds) and `account/usage/read` (`dailyUsageBuckets` with `startDate` and `tokens`).
  - The CLI path inside the ChatGPT app: `/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex`.
