# Implementation Plan: Codex Tasks, Limits and Usage

**Branch**: none (living spec on main) | **Date**: 2026-11-10 | **Spec**: [spec.md](./spec.md)

## Summary

Agent Pulse shows Codex next to Claude Code. Running Codex Desktop chats are read every 1.5 s from the
two local SQLite databases Codex Desktop keeps (`state_<N>.sqlite` with the threads,
`thread_history_<N>.sqlite` with the turns), opened read-only, and merged into the session list as
always-running rows that open with a `codex://threads/<id>` link. Codex plan limits and account daily
token totals come from the installed Codex CLI, started as `codex app-server --listen stdio://` and
asked `account/rateLimits/read` and `account/usage/read` over JSON lines, on the same adaptive schedule
as the Claude `/usage` probe. A pure helper (`src/shared/usageDisplay.ts`) decides which provider data
is visible and which one gauge per provider the compact views show. Two settings switches, Claude and
Codex, hide a provider and stop its limit checks.

## Technical Context

**Language/Version**: TypeScript 6, Electron 45 (its bundled Node provides `node:sqlite`), React 19

**Primary Dependencies**: none at runtime; `node:sqlite` (`DatabaseSync`) and `node:child_process` from the Electron runtime

**Storage**: reads Codex Desktop's databases in `$CODEX_HOME` or `~/.codex` (read-only, history database attached with `mode=ro`); the two provider switches are stored in `~/Library/Application Support/agent-pulse/settings.json`; Codex usage is kept in memory only

**Testing**: Vitest; `test/codexSessions.test.ts` builds throwaway Codex databases in a temp folder via `CODEX_HOME`; `test/usageDisplay.test.ts` covers provider selection and gauges

**Target Platform**: macOS 13 or later, Apple Silicon first

**Project Type**: desktop-app (menu-bar app with a collector utility process)

**Performance Goals**: Codex task list refreshed with the Claude session poll every 1.5 s (`SESSIONS_MS`); Codex limits looked at every 15 s (`LIMITS_TICK_MS`) and checked only when due under the automatic steps of 1, 2, 3, 4, 5, 10 and 20 minutes or a fixed interval (see 004-plan-limits)

**Constraints**: one Codex check is bounded by a 12 s timeout and a 2,000,000-character reply-line cap, then SIGTERM to the CLI's process group and SIGKILL 1 s later; the login-shell lookup for `codex` has a 5 s timeout; a Codex failure never blocks Claude collection

**Scale/Scope**: a handful of running Codex chats; at most 2 limit windows and 31 daily totals

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Glanceable and Out of the Way** ✅ Codex rows join the same list under Running; the pill keeps to one named gauge per provider when both are shown; both providers are on by default, so nobody has to configure anything.
- **II. Light on the Mac** ✅ with a noted cost. All Codex reads run in the collector utility process (`src/main/worker.ts`). Codex limit checks follow the adaptive schedule, driven by Codex activity only, and a provider that is off is never checked: the CLI is not even started. The cost (a SQLite open and query every 1.5 s, and a child process per Codex check) is recorded under Complexity Tracking.
- **III. Local-First and Private** ✅ Codex databases are opened read-only and nothing is written to the Codex folder. Account data comes through the provider's own CLI and its existing sign-in; no credentials are read and no conversation content is sent. The CLI itself contacts OpenAI for account limits and totals, which the README states.
- **IV. Fragile Sources Are Contained** ✅ The databases are read only by `src/core/codexSessions.ts`, the app-server protocol only by `src/core/codexUsage.ts`. Any database error returns no Codex rows; any CLI problem returns "Codex limits unavailable" or no Codex usage. Parsers skip unknown or malformed values. The spec lists every fragile source.
- **V. Tested Core** ⚠️ partial. Task selection and provider and gauge selection are pure and tested (`test/codexSessions.test.ts`, `test/usageDisplay.test.ts`). The app-server reply parsing in `src/core/codexUsage.ts` (`parseWindows`, `parseDailyTokens`) has no test yet; see Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/008-codex/
├── spec.md          # What Codex support does (the contract)
├── plan.md          # This file
├── research.md      # Decisions taken while building it
├── data-model.md    # Codex task, limit window, usage, provider switches
└── tasks.md         # Delivered tasks (all done)
```

### Source Code (repository root)

```text
src/
├── core/
│   ├── codexSessions.ts   # running Codex Desktop chats from the local SQLite databases
│   ├── codexUsage.ts      # finds the Codex CLI, asks codex app-server for limits and daily tokens
│   ├── status.ts          # projectName, compareSessions (shared with Claude sessions)
│   └── types.ts           # SessionSource 'codex', CodexLimitWindow, CodexUsage, Snapshot.codex
├── shared/
│   ├── usageDisplay.ts    # displayedCodex, usageGauges, formatLimitWindow
│   └── types.ts           # UsageProviders, defaultSettings.usageProviders
├── main/
│   ├── worker.ts          # polls Codex tasks with sessions, probes Codex limits per provider track
│   ├── openSession.ts     # codex://threads/<id>
│   ├── settings.ts        # readUsageProviders (older single choice carried over)
│   ├── index.ts           # Codex lines in the tray menu, provider-aware tray text
│   └── alerts.ts          # Codex windows in limit warnings
└── renderer/src/
    ├── App.tsx            # applies displayedCodex before rendering
    ├── Pill.tsx           # provider-labelled gauges
    ├── VerticalPanel.tsx  # Claude and Codex limit cards
    ├── Strip.tsx          # Codex limits in the strip and ticker
    ├── parts.tsx          # CodexLimitBars, CodexTotals, Codex source tag
    ├── icons.tsx          # Ring with a labelled percentage
    ├── format.ts          # sourceLabel 'Codex'
    ├── styles.css         # .provider-codex colours
    └── settings/UsagePage.tsx  # provider switches, Codex limit card

scripts/snapshot.ts        # prints Codex tasks with the Claude snapshot

test/
├── codexSessions.test.ts
└── usageDisplay.test.ts
```

**Structure Decision**: Follows the constitution's layout. Each fragile Codex source has one module in
`src/core` with no Electron import; the visibility and gauge rules live in `src/shared` so the main
process (menu, alerts) and the renderer (pill, panel, strip, settings) apply the same rules. The worker
only schedules and merges.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| A read-only SQLite open, attach and query of the Codex databases every 1.5 s, even when Codex usage is switched off | Codex tasks must appear as quickly as Claude sessions, and the session list always shows every session | A slower poll would make Codex rows lag Claude rows; the query is small and returns at once when no database exists |
| A child process per Codex limit check (`codex app-server`), and possibly a `zsh -lc` login shell to find `codex`, because the CLI path is not cached | Codex account limits are only available through the CLI and its sign-in | Reading Codex credentials and calling the API directly would break principle III; on automatic checks the schedule keeps them to one a minute at most while Codex works and one every 20 minutes when idle, plus manual and after-reset checks |
| No unit test yet for `parseWindows` and `parseDailyTokens` (principle V) | Delivered before the test rule; the parsers are defensive (type checks, bounds, skipping bad entries) | Gap to close: the next change to `src/core/codexUsage.ts` starts with a test built on a sample app-server reply |
