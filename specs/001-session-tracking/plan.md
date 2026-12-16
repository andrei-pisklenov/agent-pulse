# Implementation Plan: Session Tracking

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Agent Pulse lists every Claude Code session on the Mac with a status the user can act on: needs input, running,
finished (unseen), idle or ended. A collector in an Electron utility process polls Claude Code's per-process status
files, the Claude desktop app's session store and the transcripts; `src/core` turns them into sessions with a
derived status, the pending question, snoozes and today's wait stats, and persists what it must remember in
`state.json`. The main process opens a clicked session through the desktop or VS Code deep link, or the right
Terminal or iTerm tab.

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Electron 45 (utility process, `shell.openExternal`), React 19 for display; Node `fs`,
`child_process` (`ps`, `pgrep`, `osascript`, `open`). No runtime npm dependencies.

**Storage**: `~/Library/Application Support/agent-pulse/state.json` (tracked states, wait stats, snoozes); see
[data-model.md](./data-model.md). Source files are read only.

**Testing**: Vitest (`test/status.test.ts`, `test/pending.test.ts`, `test/transcripts.test.ts`)

**Target Platform**: macOS 13 or later, Apple Silicon

**Project Type**: desktop-app (menu-bar app)

**Performance Goals**: status files polled every 1.5 s; desktop store and transcripts every 10 s; transcripts read
incrementally in chunks of up to 8 MB, only bytes added since the last read; pending question read from the last
256 KB and cached per file size; desktop records older than 24 h not read.

**Constraints**: nothing runs on the main process but opening a session; snapshots and `state.json` written only
when changed; collector restarts 2 s after a crash.

**Scale/Scope**: tens of concurrent sessions; transcript history of many gigabytes.

## Constitution Check

- ✅ **I. Glanceable and Out of the Way**: statuses sort so needs-input is on top, the question is shown without
  opening the session, and snoozed waits leave the counts; opening a session is one click.
- ✅ **II. Light on the Mac**: all polling in the collector utility process, cheap status poll at 1.5 s and heavier
  reads at 10 s, incremental transcript reads, tail-only pending reads with a size cache, writes only on change.
- ✅ **III. Local-First and Private**: reads only local files Claude Code and the Claude app keep; writes only
  `state.json` under Agent Pulse's folder; the question text never leaves the Mac.
- ✅ **IV. Fragile Sources Are Contained**: status files in `liveSessions.ts`, desktop store in
  `desktopSessions.ts`, transcript tail in `pending.ts`, transcripts in `transcripts.ts`; each parser skips
  unknown, partial or missing input and retries on the next poll; the sources are named in the spec.
- ✅ **V. Tested Core**: status derivation, ordering, project names, pending-prompt parsing and the token ledger are
  plain TypeScript in `src/core` with Vitest tests. Opening a session (`src/main/openSession.ts`) is Electron and
  AppleScript glue without tests.

## Project Structure

### Documentation (this feature)

```text
specs/001-session-tracking/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
└── tasks.md
```

### Source Code (repository root)

```text
src/core/
├── paths.ts            # ~/.claude/sessions, ~/.claude/projects, desktop store
├── liveSessions.ts     # per-process status files, alive check
├── desktopSessions.ts  # Claude app session store
├── status.ts           # deriveStatus, compareSessions, projectName
├── pending.ts          # what a waiting session asks
├── transcripts.ts      # transcript listing and incremental reads (shared with 005, 011)
├── collector.ts        # sessions, snoozes, wait stats, persisted state
└── types.ts            # Session, SessionStatus, AttentionStats
src/main/
├── worker.ts           # collector utility process: polling, state.json, snapshots
├── openSession.ts      # deep links, Terminal/iTerm tab, resume
└── index.ts            # open, markRead and snooze messages
src/renderer/src/
├── parts.tsx           # session rows, snooze and dismiss buttons, wait stats
└── format.ts           # status labels, ages
test/
├── status.test.ts
├── pending.test.ts
└── transcripts.test.ts
```

**Structure Decision**: Source parsing and status logic stay in `src/core` without Electron; `src/main/worker.ts`
schedules it in a utility process, and `src/main/openSession.ts` holds the macOS-specific opening code. Rendering
of rows belongs to 002-panel-and-pill.

## Complexity Tracking

No violations.
