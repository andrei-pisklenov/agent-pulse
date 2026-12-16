# Implementation Plan: Background Tasks

**Branch**: none (living spec on main) | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

## Summary

A session whose turn ended while background commands, agents, workflows or timed Monitors still run stays running,
marked "in background" with the number of tasks. The token ledger that already reads every transcript line
incrementally also feeds each main-transcript line to `parseTaskLine`, which pulls out launches and ends;
`BackgroundTasks` keeps the open tasks per session. `deriveStatus` turns an idle session with open tasks into
running, holds it for a 15-second grace after the last task ends, and then marks it finished.

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: none beyond Node `fs` in `src/core`; Electron 45 and React 19 only for display.

**Storage**: open tasks in memory, rebuilt from transcripts on start; `background` and `backgroundEndedAt` in each
session's tracked state in `state.json` (see [data-model.md](./data-model.md)).

**Testing**: Vitest (`test/backgroundTasks.test.ts`, `test/status.test.ts`, `test/transcripts.test.ts`)

**Target Platform**: macOS 13 or later, Apple Silicon

**Project Type**: desktop-app (menu-bar app)

**Performance Goals**: no extra file reads: tasks are parsed in the same incremental pass as tokens (10-second
transcript read, chunks of up to 8 MB); one regex test per line, JSON parsed only on hinted lines under 256 KB;
one extra incremental read of a single transcript when a turn ends.

**Constraints**: a finished state no later than about 30 s after the last task ends (10 s read + 15 s grace + 1.5 s
status poll).

**Scale/Scope**: transcripts of many gigabytes; a handful of open tasks per session.

## Constitution Check

- ✅ **I. Glanceable and Out of the Way**: the session stays under Running with a calmer icon and a task count, and
  the finish sound waits until the work is really done.
- ✅ **II. Light on the Mac**: piggybacks on the existing incremental transcript read; a cheap regex gate per line;
  background-only sessions don't speed up the limits probe.
- ✅ **III. Local-First and Private**: reads local transcripts only; nothing new is stored beyond two state fields.
- ✅ **IV. Fragile Sources Are Contained**: all task formats are parsed in `src/core/backgroundTasks.ts`; unknown or
  malformed lines are ignored; lost ends expire after 24 h; the formats are named in the spec.
- ✅ **V. Tested Core**: launch and end parsing, counting rules, the grace period and the ledger wiring have Vitest
  tests built on samples of the transcript shapes.

## Project Structure

### Documentation (this feature)

```text
specs/011-background-tasks/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
└── tasks.md
```

### Source Code (repository root)

```text
src/core/
├── backgroundTasks.ts  # parseTaskLine, BackgroundTasks (open tasks, count)
├── transcripts.ts      # TokenLedger feeds main-transcript lines; refresh(), backgroundTasks()
├── status.ts           # deriveStatus background branch, BACKGROUND_GRACE_MS
├── collector.ts        # refresh on turn end, pass the count, Session.background
└── types.ts            # Session.background
src/main/
└── worker.ts           # background-only sessions don't mark Claude active for limits
src/renderer/src/
├── format.ts           # "In background · N tasks"
└── icons.tsx           # calmer running icon
test/
├── backgroundTasks.test.ts
├── status.test.ts
└── transcripts.test.ts
```

**Structure Decision**: Parsing and counting live in a new core module without Electron; the existing token
ledger is the only reader of transcripts, so tasks are collected in the same pass.

## Complexity Tracking

No violations.
