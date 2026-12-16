# Feature Specification: Session Tracking

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Find every Claude Code session I have open, in the terminal, the Claude desktop app and VS Code, show which one needs my input, which are running and which finished while I wasn't looking, tell me what a waiting session is asking, and let me jump to it with one click."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See which session needs me (Priority: P1)

A developer runs several Claude Code sessions at once. Without opening any of them, they see every session
with its status: **needs input**, **running**, **finished** (a turn ended and they have not looked yet) or
**idle**, with the sessions that need them at the top.

**Why this priority**: This is the reason the app exists. Every other surface (panel, pill, menu-bar icon,
switcher, alerts) shows these statuses.

**Independent Test**: Start three `claude` sessions in a terminal; let one ask a permission question, keep one
working and let one finish a turn. Within two seconds the list shows them as needs input, running and finished,
in that order.

**Acceptance Scenarios**:

1. **Given** a session is working on a turn, **When** the list updates, **Then** it shows as running.
2. **Given** a session stops to ask a question or a permission, **When** the list updates, **Then** it shows as
   needs input and sorts above every other status; of several waiting sessions, the one waiting longest is first.
3. **Given** a running session ends its turn and nobody opens it, **When** the list updates, **Then** it shows as
   finished, timed from when the turn ended.
4. **Given** a session was already idle when Agent Pulse first saw it, **When** the list updates, **Then** it
   shows as idle, not finished.
5. **Given** the same session is reachable through two process files, **When** the list updates, **Then** it is
   listed once.

---

### User Story 2 - Know what a waiting session is asking (Priority: P1)

For a session that needs input, the user reads what it is asking (the question, the plan to approve or the
permission it wants) before deciding whether to switch to it.

**Why this priority**: It decides whether the user must switch now or can carry on; without it every wait is an
interruption.

**Independent Test**: Make a session ask an `AskUserQuestion` question and another ask permission to run a shell
command; each row shows the question text or "Allow Bash: <description>".

**Acceptance Scenarios**:

1. **Given** a waiting session's last unanswered tool call is a question to the user, **When** it is shown,
   **Then** the question text is shown (several questions joined by " · ").
2. **Given** the pending tool call is a permission request, **When** it is shown, **Then** the text names the tool
   and what it touches (command description or command, last two parts of a file path, or URL).
3. **Given** there is no unanswered tool call, **When** it is shown, **Then** the last non-empty line the assistant
   wrote is shown.
4. **Given** the text is long or spans lines, **When** it is shown, **Then** it is one line of at most 240
   characters, ending in "…" when cut.

---

### User Story 3 - Jump to a session (Priority: P1)

Clicking a session opens it where it lives: the Claude desktop app for desktop sessions, VS Code for VS Code
sessions, and the right Terminal or iTerm tab for terminal sessions.

**Why this priority**: Knowing a session waits is only useful if getting there is one click.

**Independent Test**: Click a terminal session's row while another Terminal tab is in front; the tab running that
session comes to the front.

**Acceptance Scenarios**:

1. **Given** a desktop-app session, **When** the user clicks it, **Then** the Claude app opens that session.
2. **Given** a VS Code session, **When** the user clicks it, **Then** VS Code opens that session.
3. **Given** a terminal session in Terminal or iTerm, **When** the user clicks it, **Then** the window and tab
   running it come to the front.
4. **Given** a terminal session whose tab cannot be found, **When** the user clicks it, **Then** the app that runs
   it is brought to the front; if no such app is found either, a new Terminal window resumes the session in its
   folder.
5. **Given** a finished session, **When** the user opens it from Agent Pulse, **Then** it becomes idle at once.

---

### User Story 4 - Clear "finished" by looking (Priority: P2)

A finished session stops being finished once the user has seen it: by opening it from Agent Pulse, by focusing it
in the Claude desktop app, or by dismissing it.

**Why this priority**: "Finished" is only useful while it means "not seen yet".

**Independent Test**: Let a desktop session finish, then click it in the Claude app (not through Agent Pulse);
within about 12 seconds it shows as idle.

**Acceptance Scenarios**:

1. **Given** a finished desktop session, **When** the user focuses it in the Claude app after the turn ended,
   **Then** it becomes idle.
2. **Given** a finished session of any kind, **When** the user dismisses it, **Then** it becomes idle without being
   opened.
3. **Given** a finished session, **When** a new turn starts, **Then** the finished mark is cleared.
4. **Given** a finished session and Agent Pulse restarts, **When** the list updates, **Then** it is still finished.

---

### User Story 5 - Snooze a question that can wait (Priority: P2)

The user snoozes a waiting session for 15 minutes. It stays in the list, marked snoozed with the time left, but the
pill and the menu-bar icon no longer count it as needing them, and it raises no alerts.

**Why this priority**: Keeps the "needs you" count honest when the user has chosen to answer later.

**Independent Test**: Snooze a waiting session; the pill's and menu bar's needs-input counts drop by one, the row
shows "snoozed · 15m left", and no alert fires for it.

**Acceptance Scenarios**:

1. **Given** a waiting session, **When** the user snoozes it, **Then** it stays under needs input, marked snoozed
   with the minutes left, and for 15 minutes is left out of the pill's and the menu-bar icon's needs-input counts
   and of alerts.
2. **Given** a snoozed session, **When** the user wakes it (snooze again), **Then** the snooze is cleared at once.
3. **Given** a snoozed session, **When** it stops waiting, **Then** the snooze is dropped, so its next wait is not
   snoozed.
4. **Given** a snoozed session and Agent Pulse restarts, **When** the list updates, **Then** the snooze still holds
   until its time runs out.

---

### User Story 6 - Recently ended desktop sessions (Priority: P3)

Desktop-app sessions that ended in the last 24 hours stay listed as **ended**, below everything else, so the user
can reopen one.

**Why this priority**: Convenient, not essential.

**Independent Test**: Close a desktop session whose last activity was an hour ago; it is listed as ended and
clicking it opens it in the Claude app.

**Acceptance Scenarios**:

1. **Given** a desktop session with no running process and last activity within 24 hours, **When** the list
   updates, **Then** it is listed as ended, newest first.
2. **Given** such a session is archived in the Claude app, or its last activity is older than 24 hours, **When**
   the list updates, **Then** it is not listed.

---

### User Story 7 - How long sessions waited on me today (Priority: P3)

The user sees the total time sessions waited for them today, the longest single wait and how many waits there
were.

**Why this priority**: A nudge to answer faster; informative only.

**Independent Test**: Let one session wait 5 minutes and answer it; "Waited on you 5m today" appears.

**Acceptance Scenarios**:

1. **Given** a session waited and was then answered, **When** the stats update, **Then** that wait is added to
   today's total, count and longest wait.
2. **Given** a session is waiting now, **When** the stats update, **Then** its wait so far (counted from midnight
   at the earliest) is included.
3. **Given** local midnight passes, **When** the stats update, **Then** they start again from zero.

### Edge Cases

- A process file left behind by a dead process is skipped. A process that exists but belongs to another user
  still counts as alive.
- A process file that is half-written, not JSON or missing required fields (process id, session id, folder) is
  skipped and read again on the next poll.
- Process files for anything other than an interactive session (for example scripted, non-interactive runs) are
  skipped.
- Sessions running in Agent Pulse's own limits-probe folder are hidden (see 004-plan-limits).
- An unknown raw status is treated as idle.
- A session that goes from needs input straight to idle (for example the user cancelled) becomes idle, not
  finished.
- A session whose turn ended but whose background work still runs stays running; that rule is specified in
  011-background-tasks.
- A desktop record not rewritten in the last 24 hours is not read; if a running desktop session's record is that
  old, the session shows its folder name as title until the app rewrites the record.
- Until the first full transcript scan has finished (it can take seconds on a large history), a waiting session
  has no question text yet.
- A wait that started before midnight and ends after it counts in full toward the new day; a wait cut short by
  the session's process exiting still counts.
- A working folder inside `.claude/worktrees/` shows the repository's name as project.
- A missing session folder, desktop store or transcript folder yields an empty list, not an error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST list every running interactive Claude Code session on the Mac, from the terminal, the
  Claude desktop app (Code tab) and the VS Code extension, and tell the three sources apart.
- **FR-002**: System MUST derive one status per session: needs input (raw status waiting), running (raw status
  busy, or idle with background work as in 011-background-tasks), finished (a turn ended, busy → idle, and the
  user has not seen it since), idle, or ended (a recent desktop session with no running process).
- **FR-003**: System MUST NOT mark a session finished when it was already idle the first time it was seen.
- **FR-004**: System MUST clear "finished" when the user opens the session from Agent Pulse, dismisses it, focuses
  it in the Claude desktop app after the turn ended, or a new turn starts.
- **FR-005**: System MUST keep each session's tracked status, the snoozes and today's wait stats across app
  restarts, and forget sessions that are gone.
- **FR-006**: System MUST order sessions: needs input (longest waiting first), then running, finished, idle and
  ended (each newest first).
- **FR-007**: System MUST title each session with its session name if set, else the desktop app's title, else the
  folder name; and show the project as the folder name, or the repository name for a worktree under
  `.claude/worktrees/`.
- **FR-008**: System MUST show the model last used by the session's main conversation, falling back to the
  desktop app's recorded model.
- **FR-009**: For a waiting session, System MUST show what it asks: the last tool call without a result (question
  text; "Approve the plan" for a plan; "Allow <tool>: <detail>" for a permission, with MCP server prefixes
  removed), else the assistant's last non-empty line; one line, at most 240 characters. Only the last 256 KB of
  the transcript is read, and it is not read again while the file size is unchanged.
- **FR-010**: Users MUST be able to snooze a waiting session for 15 minutes and wake it again. A snoozed session
  stays in the needs-input group (and in the group's count, the menu-bar menu's session list and the switcher's
  Needs input tab), but is left out of the pill's waiting count and glow, the menu-bar icon's waiting mood and "!"
  count, and alerts. A snooze ends when its time runs out or the session stops waiting.
- **FR-011**: Clicking a session MUST open it: desktop sessions through the Claude app's session link, VS Code
  sessions through the VS Code extension's session link, terminal sessions by bringing their Terminal or iTerm tab
  to the front, else by activating the app that runs the process, else by resuming the session
  (`claude --resume`) in a new Terminal window in its folder. Codex rows are opened as in 008-codex.
- **FR-012**: System MUST list desktop sessions that are not running, not archived and active within the last
  24 hours as ended.
- **FR-013**: System MUST keep today's wait stats (total time waited, longest wait, number of waits), including
  waits still open (counted from local midnight at the earliest), and reset them at local midnight.
- **FR-014**: System MUST hide sessions whose folder is the limits-probe folder.
- **FR-015**: System MUST read session sources only; it MUST NOT write to Claude Code's or the Claude app's files.
- **FR-016**: Unreadable, partial or unknown input MUST be skipped silently and retried on the next poll, never
  shown as wrong data or a crash.

### Key Entities

- **Session**: one Claude Code conversation as shown: id, source (terminal, desktop, VS Code, Codex), title,
  folder and project, status and since when, what it waits for and asks, snoozed-until, background task count
  (011), start time, desktop session id, model, tokens (005-token-usage).
- **Tracked state**: what is remembered per session between polls: last raw status and since when, when it
  finished (if unseen), background flags (011).
- **Wait stats**: today's total waited time, longest wait and number of waits.
- **Snooze**: session id and the time the snooze ends.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A status change in a running session shows in Agent Pulse within 2 seconds.
- **SC-002**: Opening a session from Agent Pulse clears its finished mark immediately; focusing it in the Claude
  app clears it within about 12 seconds.
- **SC-003**: A waiting session's question is shown in the same update that shows it waiting, once the first
  transcript scan is done.
- **SC-004**: One click brings the right Terminal or iTerm tab to the front when Automation access is granted.
- **SC-005**: Polling session files costs only small JSON reads; after the first scan, a transcript is re-read
  from the start only if the file shrank.
- **SC-006**: Restarting Agent Pulse keeps finished marks, snoozes and today's wait stats.

## Assumptions

- Claude Code writes one status file per running process and keeps it current; the desktop app keeps one record
  per Code session. Both are undocumented.
- Bringing a Terminal or iTerm tab to the front needs macOS Automation access; without it the app is activated
  instead (permission tests: 009-settings-and-setup).
- Showing the question text and the snooze button in rows can be switched off ("Show what waiting sessions ask");
  the wait stats can be switched off and show only while the Claude usage provider is on (settings:
  009-settings-and-setup; display: 002-panel-and-pill).
- Alerts for waiting and finished sessions are in 006-alerts; menu-bar counts in 003-menu-bar-icon; Codex rows in
  008-codex; per-session tokens in 005-token-usage.
- **Fragile sources** (undocumented, may change with any Claude update):
  - `~/.claude/sessions/<pid>.json`: fields `pid`, `sessionId`, `cwd`, `startedAt`, `kind` (`interactive`),
    `entrypoint` (`claude-desktop`, `claude-vscode`, else terminal), `name`, `status` (`busy` / `waiting` /
    `idle`), `statusUpdatedAt`, `waitingFor`, `hostSessionId`.
  - The Claude desktop app's store `~/Library/Application Support/Claude/claude-code-sessions/<account>/<org>/local_*.json`:
    fields `sessionId` (`local_…`), `cliSessionId`, `title`, `cwd`, `model`, `isArchived`, `createdAt`,
    `lastActivityAt`, `lastFocusedAt`.
  - Transcript layout `~/.claude/projects/<folder>/<session id>.jsonl` and line shapes: `type` `assistant` /
    `user`, `message.content` blocks `tool_use` (`id`, `name`, `input`), `tool_result` (`tool_use_id`) and `text`;
    tool names `AskUserQuestion` (`input.questions[].question`), `ExitPlanMode`, `Bash`, `Edit`, `Write`,
    `MultiEdit`, `NotebookEdit`, `WebFetch`, `mcp__<server>__<tool>`.
  - The deep link `claude://code/continue?session=<local id>` (found by trying it out) and
    `vscode://anthropic.claude-code/open?session=<id>`.
  - The `tty` property of Terminal tabs and iTerm2 sessions in AppleScript, and `claude --resume <id>`.
