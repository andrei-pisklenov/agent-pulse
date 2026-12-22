# Implementation Plan: Claude Plan Limits

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Show the Claude plan's 5-hour and weekly limits, their reset times and a pace forecast in the pill, panel, strip and Settings › Usage. The collector utility process starts the person's own `claude` CLI in a hidden pseudo-terminal, answers the folder trust prompt, types `/usage`, replays and parses the screen, and detects a signed-out CLI through `claude auth status`. A small pure scheduler decides when the next probe is due: adaptive steps from 1 to 20 minutes that follow session activity, or a fixed interval, plus a re-read right after a reset. A sign-in flow opens Terminal on `claude auth login` and refreshes once it succeeds.

## Technical Context

**Language/Version**: TypeScript ~6.0, Node.js 22.12 or later (Electron's bundled Node at run time)

**Primary Dependencies**: Electron 45 (`utilityProcess`, `shell`, `dialog`), React 19 for the views, electron-vite 6; macOS `/usr/bin/script`, `/bin/sh`, `/bin/zsh`; no runtime npm dependencies

**Storage**: `settings.json` in `~/Library/Application Support/agent-pulse` (`limitsCheckMinutes`, `features.paceForecast`); the empty probe folder `…/agent-pulse/probe`; `…/agent-pulse/sign-in/` (the `.command` script and the `signed-in` marker). Limits and probe tracks live in memory in the collector.

**Testing**: Vitest 5 (`test/usageScreen.test.ts`, `test/probePlan.test.ts`, `test/forecast.test.ts`, `test/usageDisplay.test.ts`); `yarn snapshot --limits` runs one real probe from a terminal.

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first

**Project Type**: desktop-app (menu-bar app with a collector utility process)

**Performance Goals**: due-check tick every 15 s (costs nothing); automatic waits 1, 2, 3, 4, 5, 10, 20 min; first probe at startup; probe ends as soon as both bars are read, hard timeout 30 s; sign-out answered within about 15 s of the `/usage` screen

**Constraints**: one probe at a time; probe killed by process group (SIGTERM, SIGKILL after 2 s); no MCP servers, no hooks, no transcript, no model tokens; never reads credentials

**Scale/Scope**: one Claude account per Mac; three bars on screen (session, all-models week, per-model weeks recorded only)

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ Limits show in the pill at rest with three colour levels; forecast and reset are one hover away; automatic checks need no setting; the sign-out state replaces the bars with one button that fixes it.
- **II. Light on the Mac** ✅ with a justified cost. Probing runs in the collector utility process; the schedule backs off to one probe every 20 minutes when nothing runs and only shortens while Claude sessions work; a disabled Claude provider is never probed. Each probe is a short-lived child process chain, recorded under Complexity Tracking.
- **III. Local-First and Private** ✅ Limits are read through the CLI's own sign-in; no credentials are read; the probe runs in its own empty folder with `AGENT_PULSE_PROBE=1`, no MCP servers, hooks off, no tokens and no transcript.
- **IV. Fragile Sources Are Contained** ✅ The screen format lives in `src/core/usageScreen.ts`, the process handling in `src/core/usageProbe.ts`; every failure becomes a named error or "signed out", the last good numbers stay; each format change (trust prompt 2.1.317, signed-out screen 2.1.319, bar marker 2.1.341, promotion badge 2.1.354) came with a test on a sample of the new screen.
- **V. Tested Core** ✅ Screen parsing, reset-time parsing, the schedule and the forecast are plain TypeScript in `src/core` with Vitest tests; `src/shared/usageDisplay.ts` is tested too. The probe's process handling and the sign-in glue are not unit-tested.

## Project Structure

### Documentation (this feature)

```text
specs/004-plan-limits/
├── spec.md          # What the feature does and why
├── plan.md          # This file
├── research.md      # Decisions taken along the way
├── data-model.md    # Limits, probe track, forecast, settings
└── tasks.md         # Delivered work, all checked
```

### Source Code (repository root)

```text
src/
├── core/
│   ├── usageProbe.ts        # finds claude, runs the pty probe, trust prompt, sign-out check
│   ├── usageScreen.ts       # screen replay, trust-prompt marker, bar and reset-time parsing
│   ├── probePlan.ts         # adaptive / fixed schedule, reset re-reads
│   ├── forecast.ts          # pace forecast, time-to-reset text
│   ├── collector.ts         # setLimits (keep last good numbers), hidden probe folder
│   └── types.ts             # LimitWindow, Limits
├── main/
│   ├── worker.ts            # 15 s due tick, activity tracking, forced refreshes
│   ├── signIn.ts            # Terminal sign-in via .command file and marker
│   ├── settings.ts          # limitsCheckMinutes load and legacy migration
│   └── index.ts             # IPC for refresh and sign-in
├── shared/
│   ├── types.ts             # Settings.limitsCheckMinutes, features.paceForecast
│   └── usageDisplay.ts      # gauges for the pill and menu-bar text
└── renderer/src/
    ├── parts.tsx            # LimitBars, signed-out view, pace text
    ├── format.ts            # limitLevel colours, clock formatting
    ├── Pill.tsx             # limit gauges at rest
    ├── VerticalPanel.tsx    # bars in the panel
    ├── Strip.tsx            # compact bars and ticker
    └── settings/UsagePage.tsx  # limit cards, Check limits, Check now, forecast switch

test/
├── usageScreen.test.ts
├── probePlan.test.ts
├── forecast.test.ts
└── usageDisplay.test.ts

scripts/
└── snapshot.ts              # yarn snapshot --limits
```

**Structure Decision**: The fragile `/usage` format and the probe process sit in `src/core` (no Electron), so they can be tested and run from `scripts/snapshot.ts`. Scheduling state lives in the collector utility process (`src/main/worker.ts`); the main process only forwards refresh and sign-in requests. Views read limits from the snapshot and share formatting through `src/core/forecast.ts` and `src/renderer/src/format.ts`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Recurring child processes (`sh`, `cat`, `script`, `claude`, and `claude auth status` on a no-plan screen) | Plan limits exist in no local file; only the CLI can read them with its own sign-in | Reading credentials and calling the service directly breaks principle III. The cost is held down by the adaptive schedule (20 min when idle), no MCP servers or hooks, ending as soon as both bars are read, a 30 s hard timeout and a process-group kill. |
