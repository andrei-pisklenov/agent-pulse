# Research: Background Tasks

Decisions recorded in `src/core/backgroundTasks.ts`, `src/core/status.ts`, `src/core/collector.ts`,
`src/main/worker.ts` and commit "Sessions: keep running while background tasks run" (2026-12-04).

## Read launches and ends from the main transcript

- **Decision**: Track background work from the session's main transcript: launches in tool results, ends as
  `<task-notification>` notices with a status.
- **Rationale**: Claude Code's status file only says the session is idle while it waits on background work; the
  transcript is the only local record of what was launched and what ended.
- **Alternatives considered**: None recorded.

## A 15-second grace after the last task ends

- **Decision**: Keep the session running for 15 s after its last background task ends.
- **Rationale**: "A finished task wakes Claude up a moment later. Until then the session stays 'running', so it
  doesn't flash 'finished' (and play the sound) between the task ending and the next turn."
- **Alternatives considered**: None recorded.

## Only tasks of the current process, and never forever

- **Decision**: Count only tasks launched since the current `claude` process started; drop timed Monitors at their
  timeout and any task with no end after 24 hours; never count persistent Monitors.
- **Rationale**: A resumed session would otherwise inherit tasks whose end was never written. "A persistent one
  watches indefinitely and isn't work Claude waits for."
- **Alternatives considered**: None recorded.

## Ends only for ids the session launched; subagents ignored

- **Decision**: An end removes a task only from the session that launched it, and subagent transcripts are not read
  for tasks.
- **Rationale**: "Tool output can quote other sessions' notifications." "A background agent's own tasks are its
  business; its notification waits for them."
- **Alternatives considered**: None recorded.

## Cheap line filtering

- **Decision**: Skip request-copy lines (`api-request-blob`); read ends with a regex on the raw line without
  parsing JSON; parse JSON for launches only when one regex hint matches and the line is under 256 KB.
- **Rationale**: "Transcripts run to gigabytes, and every line goes through this check." One regex is "several
  times faster than separate includes() calls". "The tags survive JSON escaping, so no parse is needed." Launch
  lines stay well under 256 KB (the largest seen is about 20 KB); big lines are file reads and command output.
- **Alternatives considered**: Separate `includes()` checks per field, rejected as slower.

## Refresh the transcript when a turn ends

- **Decision**: When a session goes from busy or waiting to idle, read what its main transcript gained before
  deriving its status; skip this before the first scan.
- **Rationale**: "A turn just ended: read what it launched before deciding whether the session is done." Before the
  first scan "waiting on it would stall polling".
- **Alternatives considered**: None recorded.

## Background-only sessions are not plan activity

- **Decision**: A session that is running only because of background work does not mark Claude as active for the
  limits-check schedule.
- **Rationale**: "Background tasks alone (tests, builds) don't use the plan" (`worker.ts`).
- **Alternatives considered**: None recorded.
