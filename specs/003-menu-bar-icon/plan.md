# Implementation Plan: Menu-bar icon

**Branch**: none (living spec on main) | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

The icon is drawn on a canvas in the panel's renderer. `useTrayIcon` turns the snapshot into a mood
(running, waiting, finished, the first two limit percentages). `trayIcon.ts` and `crab.ts` draw one
frame as a PNG data URL, which is sent to the main process. The main process decodes it into a
template `nativeImage` and sets it on the `Tray`. The text next to the icon and the click menu are
built in the main process (`src/main/index.ts`) from the latest snapshot and settings. Settings ›
Menu bar reuses the same drawing code for its preview and choices. Decisions are in
[research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Electron 45 (`Tray`, `Menu`, `nativeImage`), React 19, Canvas 2D in the renderer. No runtime npm dependencies.

**Storage**: Settings `trayIcon`, `crabDance` and `trayText` in `settings.json`; see [009-settings-and-setup](../009-settings-and-setup/data-model.md).

**Testing**: Vitest exists for `src/core` and `src/shared`; this feature has no automated tests (see Complexity Tracking). Checked by hand in the installed app and with `yarn media`, which renders the menu-bar GIFs from the real drawing code.

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first.

**Project Type**: desktop-app (menu-bar app).

**Performance Goals**:
- 8 fps while animated; the asleep crab and octopus run at 2 fps with a stride of 4.
- The loop is 240 steps. The renderer caches up to 480 PNG frames and the main process caches up to 500 decoded images; each cache is cleared when full.
- Unchanged frames are not sent over IPC. Static icons draw once per mood change.
- The tray text is updated on every snapshot (every 1.5 s at most) and on settings changes.

**Constraints**:
- Template images only (alpha matters, colour is ignored).
- Icon height 36 px at 2× (18 pt).
- The drawing needs a canvas, so it runs in the panel renderer, which must not be throttled while hidden.

**Scale/Scope**: One tray item; seven icons; seven dances; a menu of at most about 20 items.

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ Counts and mood are readable without opening anything. The menu opens only on click. Zero counts are hidden. The default (crab, Walkabout, counts) needs no setup.
- **II. Light on the Mac** ✅ with a justified cost. Frames are drawn and decoded once, then reused. The sleeping animals run at 2 fps and static icons don't animate. The settings preview animates only while its page is open. The always-on crab and octopus animation is recorded under Complexity Tracking.
- **III. Local-First and Private** ✅ Nothing leaves the Mac. The icon reflects only the local snapshot.
- **IV. Fragile Sources Are Contained** ✅ No undocumented upstream format is read. The macOS behaviours relied on (template tinting, monospaced digits in the menu-bar title) are named in the spec.
- **V. Tested Core** ⚠️ The mood derivation and the "is it animated" rule are pure but untested. The drawing needs a canvas. See Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/003-menu-bar-icon/
├── spec.md
├── plan.md
├── research.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── main/
│   └── index.ts              # Tray creation, setTrayImage (decode + template + cache), updateTrayTitle, buildMenu
├── preload/
│   └── index.ts              # setTrayImage
├── shared/
│   └── types.ts              # TrayIcon, CrabDance, CRAB_DANCES, TrayText, RUNNING_MARK, defaults
└── renderer/
    └── src/
        ├── App.tsx           # calls useTrayIcon from the panel renderer
        ├── useTrayIcon.ts    # mood from snapshot, frame timer, frame cache, stride when asleep
        ├── trayIcon.ts       # icon widths, isAnimated, octopus/heartbeat/rings/spark/bars, "?" and "Z" glyphs
        ├── crab.ts           # pixel crab poses and the seven dances
        └── settings/
            └── MenuBarPage.tsx  # preview, icon choices, dance chips, text choice
```

**Structure Decision**: Drawing stays in the renderer, which has a canvas. The main process only
turns PNGs into images and owns the text and the menu, because only it can touch the `Tray`. The
menu is rebuilt on every click from the latest snapshot, so it never shows stale data.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| The crab and octopus animate even when asleep (II) | The sleeping animal breathes and snores, which tells the user the app is alive and nothing needs them | A frozen icon reads as a hung app. The cost is kept at 2 fps with cached frames |
| Icon drawing runs in the panel renderer, which is never throttled (II) | Only a renderer has a canvas; the panel's is always loaded | A separate hidden window would cost a second renderer process |
| No unit tests for mood and animation rules (V) | `isAnimated` and the mood counts are small, and the drawing needs a DOM canvas | Not justified long-term: `isAnimated` and the mood derivation can move to `src/shared` with Vitest tests; this is an open follow-up |
