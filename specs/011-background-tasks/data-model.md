# Data Model: Background Tasks

## In memory (collector process)

Defined in `src/core/backgroundTasks.ts`; rebuilt from the transcripts on every app start (the first scan reads
the last 8 days of transcripts).

### TaskLaunch

| Field | Meaning |
|---|---|
| id | Task id: `backgroundTaskId`, `agentId`, or `taskId` (workflow or Monitor). |
| at | Launch time, from the line's `timestamp`. Lines without a valid timestamp give no launch. |
| until | For a timed, non-persistent Monitor: `at + timeoutMs`; otherwise null. |

### TaskLine (result of parsing one transcript line)

| Field | Meaning |
|---|---|
| launch | A TaskLaunch, or null. |
| ended | Task ids ended on this line (notifications with a status, TaskStop results). |

### Open tasks (`BackgroundTasks`)

`session id → (task id → TaskLaunch)`. A launch adds an entry; an end removes it only if that session launched
it. Counting for a session (`count(session, since, now)`):

- removes tasks whose `until` has passed or that are older than 24 hours;
- counts the remaining tasks with `at ≥ since`, where `since` is the start time of the session's current process.

Before the first transcript scan the count is unknown (null).

## Persisted (part of `state.json`, see 001-session-tracking)

Two optional fields of a session's TrackState:

| Field | Meaning |
|---|---|
| background | True while the session is idle but waiting on background tasks. |
| backgroundEndedAt | When Agent Pulse saw the last background task end; kept during the 15 s grace. |

## State transitions (raw status idle)

```text
idle + open tasks > 0 ───────────────────────────▶ running, "In background · N tasks"   (background = true)
running in background, tasks reach 0 ────────────▶ running, "In background"            (backgroundEndedAt = now)
  within 15 s, raw status becomes busy ─────────▶ running (normal turn; finishes when it ends)
  15 s pass, still idle ─────────────────────────▶ finished, since backgroundEndedAt
count unknown (before first scan) ───────────────▶ keep last state (background → running)
```
