# Implementation Plan: Claude Token Usage

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Count Claude Code tokens from the transcripts on the Mac: per session (subagents billed to the parent), per hour for the today and this-week totals, and per day for a 31-day history shown as a chart on the Usage page. The collector utility process keeps a `TokenLedger` that reads only appended bytes every 10 seconds, and a `UsageHistory` that rolls up daily totals into a small JSON cache about once an hour. Views apply the "Count tokens" choice and never add Claude and Codex figures together.

## Technical Context

**Language/Version**: TypeScript ~6.0, Node.js 22.12 or later

**Primary Dependencies**: Electron 45 (`utilityProcess`, IPC), React 19, electron-vite 6; Node `fs/promises`; no runtime npm dependencies

**Storage**: `~/Library/Application Support/agent-pulse/history.json` (daily roll-up cache, format `v: 1`); `tokenMetric` in `settings.json`; the ledger's cursors and hourly buckets in collector memory

**Testing**: Vitest 5 (`test/transcripts.test.ts`, `test/history.test.ts`) on temporary transcript folders

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first

**Project Type**: desktop-app (menu-bar app with a collector utility process)

**Performance Goals**: token scan every 10 s after the previous one ends; only appended bytes read, 8 MiB chunks; files untouched for 8 days skipped by the ledger; history update 30 s after start, then hourly, plus on demand when Settings opens with totals older than 15 min

**Constraints**: scans and refreshes share cursors, so they run one at a time; one history update at a time; the first scan after start reads up to 8 days of transcripts and takes seconds, hence the utility process

**Scale/Scope**: all transcripts under `~/.claude/projects`; 8 days of hourly buckets; 31 days of daily totals; chart shows 7 or 30 days

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ Per-session tokens sit in each row and today/week totals in the panel footer; the cache-read choice has a sensible default; the chart is on the Usage page, out of the way.
- **II. Light on the Mac** ⚠️ Reading is incremental (offsets, partial lines), runs in the collector utility process, skips unchanged and old files; the daily roll-up is hourly and cached on disk. Transcripts are still scanned when Claude usage is off, because session tracking (background tasks, pending questions) needs the same reads; the hourly roll-up also keeps running then, see Complexity Tracking.
- **III. Local-First and Private** ✅ Counts come from local transcripts and stay on the Mac; Agent Pulse writes only `history.json` in its own folder.
- **IV. Fragile Sources Are Contained** ✅ The transcript usage format is parsed only in `parseUsageLine` (`src/core/transcripts.ts`), reused by the history; malformed or partial lines are skipped or kept for the next read, never crash.
- **V. Tested Core** ✅ `TokenLedger` and `UsageHistory` are plain TypeScript in `src/core` with tests for de-duplication, subagent billing, split lines, restarts from the cache and the window edge. The chart's day mapping in `UsagePage.tsx` is not unit-tested.

## Project Structure

### Documentation (this feature)

```text
specs/005-token-usage/
├── spec.md          # What the feature does and why
├── plan.md          # This file
├── research.md      # Decisions taken along the way
├── data-model.md    # Token counts, ledger, history cache
└── tasks.md         # Delivered work, all checked
```

### Source Code (repository root)

```text
src/
├── core/
│   ├── transcripts.ts       # listTranscriptFiles, parseUsageLine, TokenLedger
│   ├── history.ts           # UsageHistory (31-day cache in history.json)
│   ├── days.ts              # localDay
│   ├── collector.ts         # pollTokens, today/week totals, per-session tokens
│   └── types.ts             # TokenCounts, UsageTotals, DailyTokens
├── main/
│   ├── worker.ts            # 10 s token scan, hourly history updates, refreshHistory
│   └── index.ts             # asks for fresh history when Settings opens (15 min)
├── shared/
│   └── types.ts             # TokenMetric, Settings.tokenMetric, UsageHistory message
└── renderer/src/
    ├── format.ts            # tokenValue, formatTokens
    ├── parts.tsx            # row tokens, tooltip, drawer detail, Totals footer
    └── settings/UsagePage.tsx  # cards, per-provider chart, Count tokens

test/
├── transcripts.test.ts
└── history.test.ts
```

**Structure Decision**: Counting lives in `src/core` as plain TypeScript shared by the live ledger and the history roll-up; both run in the collector utility process (`src/main/worker.ts`), which posts totals in each snapshot and the daily history as a separate message. Views only format and apply the token metric.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| The hourly daily-history roll-up runs even when Claude usage is switched off (principle II: anything switched off costs nothing) | Not needed; the worker does not check the provider before `history.update()` | Not a deliberate choice. The cost is small (appended bytes only, once an hour), but a future change should skip the roll-up while Claude usage is off. The 10 s ledger scan is needed regardless, for session tracking. |
