# Implementation Plan: Alerts

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Turn snapshot changes into alerts in the main process: a Ping and a notification per session once a wait has lasted the hold-back delay, a Glass sound when a running session finishes, silence during quiet hours, and one notification per limit window when a plan limit passes a threshold or is forecast to run out. The decision logic (`isQuiet`, `dueWaits`, `limitWarnings`) is pure TypeScript in `src/main/alerts.ts`; `src/main/index.ts` holds the alerted waits, the wait timer, sound playback and notifications, and stores shown warnings in `settings.json`.

## Technical Context

**Language/Version**: TypeScript ~6.0, Node.js 22.12 or later

**Primary Dependencies**: Electron 45 (`Notification`), React 19 for the settings pages, electron-vite 6; `/usr/bin/afplay` with `/System/Library/Sounds/Ping.aiff` and `Glass.aiff`; no runtime npm dependencies

**Storage**: `settings.json` in `~/Library/Application Support/agent-pulse`: `notifyWaiting`, `sound`, `notifyAfterMinutes`, `quietHours`, `limitWarnPercent`, `warnRunOut` and the shown-warning keys `warned` (newest 60). Alerted waits and previous statuses live in main-process memory.

**Testing**: Vitest 5 (`test/alerts.test.ts`) imports the Electron-free `src/main/alerts.ts`

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first

**Project Type**: desktop-app (menu-bar app)

**Performance Goals**: alerts are evaluated only when the collector posts a changed snapshot (sessions polled every 1.5 s) or an alert setting changes; one timer for the next due wait, firing 250 ms after it is due and never sooner than 1 s; no polling of its own

**Constraints**: never takes focus; notifications silent, sound played separately; no alert during quiet hours

**Scale/Scope**: a handful of sessions and up to five limit windows (two Claude, Codex windows)

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ Alerts only for states the person must act on; the hold-back delay skips quick answers; quiet hours silence everything while the panel keeps updating; each limit warning appears once; defaults need no setup.
- **II. Light on the Mac** ✅ No polling: evaluated on snapshot changes plus one timer for the next due wait; a sound is one short `afplay` process per event.
- **III. Local-First and Private** ✅ Notifications are local; nothing leaves the Mac; only `settings.json` is written.
- **IV. Fragile Sources Are Contained** ✅ Reads no upstream format itself; works on derived statuses and limits whose sources are contained in 001, 004 and 008.
- **V. Tested Core** ⚠️ The quiet-hours, due-wait and limit-warning logic is plain TypeScript without Electron and is tested, but it lives in `src/main/alerts.ts` rather than `src/core` or `src/shared`. The Glass and launch-time rules sit in `onSnapshot` in `src/main/index.ts` and are not unit-tested. See Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/006-alerts/
├── spec.md          # What the feature does and why
├── plan.md          # This file
├── research.md      # Decisions taken along the way
├── data-model.md    # Waits, quiet hours, limit warnings, settings
└── tasks.md         # Delivered work, all checked
```

### Source Code (repository root)

```text
src/
├── main/
│   ├── alerts.ts            # isQuiet, waitKey, needsYou, dueWaits, limitWarnings
│   ├── index.ts             # onSnapshot, checkWaits, checkLimits, playSound, notify, notifyText
│   └── settings.ts          # loads quietHours and warned
├── shared/
│   └── types.ts             # alert settings and defaults, QuietHours
└── renderer/src/settings/
    ├── GeneralPage.tsx      # Alerts group
    └── UsagePage.tsx        # Limit warnings group

test/
└── alerts.test.ts
```

**Structure Decision**: Alerts are a main-process concern because they use Electron's `Notification` and react to snapshots the main process already receives; the decisions are split into the Electron-free `src/main/alerts.ts` so they can be tested, while timers, sounds and notifications stay in `src/main/index.ts`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Tested alert logic lives in `src/main/alerts.ts` instead of `src/core` or `src/shared` (principle V) | It is used only by the main process and imports `Settings` from `src/shared`; it has no Electron import and is tested as plain TypeScript | Not a deliberate rejection; moving it to `src/shared` would match the principle at no cost and is a candidate clean-up. The Glass and launch-time rules in `onSnapshot` should move with it to become testable. |
