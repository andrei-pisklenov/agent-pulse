# Feature Specification: Background Tasks

**Feature Branch**: none (living spec on main)

**Created**: 2026-12-04

**Status**: Implemented

**Input**: User description: "When a session's turn is over but it still has background commands, agents or workflows running, don't show it as finished yet. Keep it under Running, say it's in the background and how many tasks are left, and only finish it when that work is done."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A session with background work stays running (Priority: P1)

A session starts a long build in the background, or a background agent, and ends its turn. Claude Code now reports
the session as idle, but it is still working. Agent Pulse keeps it under **Running**, marked **In background ·
N tasks**, instead of showing it finished (and playing the finish sound).

**Why this priority**: Without it, a session that is clearly still working is reported finished, and the user
opens it for nothing.

**Independent Test**: In a session, run a 2-minute command in the background and let the turn end. The row shows
"In background · 1 task" under Running for the whole 2 minutes.

**Acceptance Scenarios**:

1. **Given** a session whose turn ended while it has background tasks running, **When** the list updates,
   **Then** it shows as running, marked in background with the number of tasks still running, and is not
   marked finished.
2. **Given** several background tasks, **When** one ends, **Then** the count drops by one.
3. **Given** a session running background work, **When** it is shown in the panel, strip, switcher or menu-bar
   counts, **Then** it counts as running, with a calmer running icon.

---

### User Story 2 - It finishes when the background work is done (Priority: P1)

When the last background task ends, the session turns finished, unless the task's end wakes Claude for another turn,
in which case it simply carries on running and finishes when that turn ends.

**Why this priority**: The finished state and sound must mean "all the work this turn started is done".

**Independent Test**: Let a background command end without Claude taking another turn. About 15 seconds after Agent
Pulse sees the end, the session shows as finished, timed from when the work ended.

**Acceptance Scenarios**:

1. **Given** the last background task ended and no new turn starts, **When** 15 seconds have passed since Agent
   Pulse saw the end, **Then** the session shows as finished, timed from the end of the background work.
2. **Given** the last background task ended, **When** Claude starts a new turn within those 15 seconds, **Then**
   the session stays running without showing finished in between, and finishes normally when that turn ends.
3. **Given** a background task was stopped by the user or by Claude, **When** the list updates, **Then** it no
   longer counts.

---

### User Story 3 - Old and stray tasks don't keep a session running (Priority: P2)

Tasks the user can no longer be waiting on are ignored: tasks started by an earlier `claude` process for the same
session (before a resume), Monitors past their timeout, and tasks with no end seen for a day.

**Why this priority**: A lost end must not pin a session as running forever.

**Independent Test**: Resume a session whose earlier process left a background task without an end; the resumed
session, once its turn ends, shows finished or idle, not in background.

**Acceptance Scenarios**:

1. **Given** a task launched before the session's current process started, **When** the count is taken, **Then**
   it is not counted.
2. **Given** a Monitor launched with a timeout, **When** the timeout has run out, **Then** it no longer counts.
3. **Given** a task with no end seen for more than 24 hours, **When** the count is taken, **Then** it is dropped.
4. **Given** a persistent Monitor (one with no timeout that watches indefinitely), **When** it is launched,
   **Then** it never counts as background work.

### Edge Cases

- A task-end notice quoted inside another session's output (for example a command printing a transcript) does not
  end a task, because only ids the session itself launched can be ended.
- A Monitor event notice (a notification without a status) is not an end.
- Background work started by a subagent belongs to that subagent; only the session's main transcript is read for
  launches and ends.
- Right after a turn ends, the session's transcript is read again before deciding whether it finished, so a launch
  written at the very end of the turn is not missed.
- Until the first full transcript scan is done, the background count is unknown; a session keeps its last known
  state (running in background, or not) until then. After an app restart this is the persisted state, so a session
  whose turn ended while Agent Pulse was not running can show finished until the scan finds its tasks.
- Lines that are request copies, are not JSON, or are 256 KB or longer are not read for launches; ends are still
  read from any line except request copies.
- A session that only runs background work does not make the plan-limits check run more often (see
  004-plan-limits).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST show a session whose raw status is idle but which has background tasks running as
  running, marked "In background · N task(s)" with N the number of tasks still running.
- **FR-002**: System MUST count as background tasks: commands run in the background (including a foreground
  command moved to the background), background agents, background workflows, and Monitors that have a timeout and
  are not persistent.
- **FR-003**: System MUST treat a task as ended when its end notice with a status is seen, when it is stopped, when
  a Monitor's timeout has run out, or when it has had no end for 24 hours.
- **FR-004**: System MUST count only tasks launched at or after the start of the session's current process.
- **FR-005**: System MUST only end tasks that the same session launched.
- **FR-006**: System MUST read launches and ends only from the session's main transcript, not from subagent
  transcripts.
- **FR-007**: When the last background task ends, System MUST keep the session running for 15 seconds; if no new
  turn has started by then it MUST show the session as finished, timed from when the end was seen.
- **FR-008**: When a turn ends, System MUST read what the session's transcript gained before deriving its status.
- **FR-009**: While the background count is not yet known (before the first transcript scan), System MUST keep the
  session's last known background state.
- **FR-010**: System MUST NOT treat sessions that only run background work as plan activity for the limits-check
  schedule (004-plan-limits).

### Key Entities

- **Task launch**: task id, when it was launched, and for a timed Monitor when its timeout runs out.
- **Open tasks**: per session, the launched tasks with no end yet.
- **Background state** of a tracked session (see 001-session-tracking data model): whether it is waiting on
  background work, and when that work ended.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A session whose turn ends with background tasks running never shows as finished, and never plays the
  finish sound, while those tasks run.
- **SC-002**: After the last background task ends without a new turn, the session shows as finished within
  30 seconds (next 10-second transcript read, 15-second grace, 1.5-second status poll).
- **SC-003**: A lost task stops keeping a session running after at most 24 hours; a timed Monitor stops at its
  timeout.
- **SC-004**: Reading launches and ends adds no full JSON parse for ordinary transcript lines.

## Assumptions

- Claude Code writes each launch into the tool result of the session's main transcript and each end as a
  `<task-notification>` with a status in the same transcript; its status file meanwhile only says "idle".
- The background count is shown as part of session rows (002-panel-and-pill) and the switcher (007-quick-switcher);
  finish sounds and alerts are in 006-alerts.
- **Fragile sources** (undocumented, may change with any Claude update):
  - Transcript line field `toolUseResult` with: `backgroundTaskId` (background command); `status: "async_launched"`
    with `agentId` (agent) or `taskId` (workflow); `taskId` with `timeoutMs` and `persistent: false` (Monitor);
    `task_id` with `message` (TaskStop result).
  - The line field `timestamp` (ISO time) on launch lines.
  - End notices `<task-notification>…<task-id>ID</task-id>…<status>STATUS</status>…</task-notification>` on user or
    `queue-operation` lines; a notification without `<status>` is a Monitor event.
  - Lines starting with `{"type":"api-request-blob"` are request copies.
  - Subagent transcripts in `<session id>/subagents/*.jsonl` next to the main transcript.
