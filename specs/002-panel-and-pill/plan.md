# Implementation Plan: Panel and pill

**Branch**: none (living spec on main) | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

## Summary

A frameless, always-on-top Electron `panel` window that never takes focus and sizes itself to what
the React renderer draws. The main process (`Panel`) owns placement: it moves the window during a
drag, snaps it to edges within 28 px, picks the shape from the edges, remembers the position and
reads the Dock's thickness from the display's work-area inset. The renderer (`App`) decides between
the pill, the vertical panel and the strip, handles hover intent and click-versus-drag, and reports
its content size back to the main process. Decisions and the carried-over design options are in
[research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: Electron 45 (BrowserWindow `type: 'panel'`, `screen`), React 19; built with electron-vite. No runtime npm dependencies.

**Storage**: `~/Library/Application Support/agent-pulse/settings.json` (panel settings and the saved position), through `src/main/settings.ts`; see [009-settings-and-setup](../009-settings-and-setup/spec.md).

**Testing**: Vitest exists for `src/core` and `src/shared`; this feature has no automated tests (see Complexity Tracking). Checked by hand in the installed app.

**Target Platform**: macOS 13 Ventura or later, Apple Silicon first.

**Project Type**: desktop-app (menu-bar app).

**Performance Goals**:
- Drag follows the cursor every 16 ms, only while a drag is in progress.
- Relative times refresh every 15 s.
- Snapshots arrive from the collector every 1.5 s (session poll, see 001); the renderer re-renders only on new data, settings or panel state.
- All animations are CSS keyframes on transform and opacity. The pill glow stops 20–35 s after a wait begins. Measured about 16 % of one core for the panel and GPU process while sessions run or wait.

**Constraints**:
- The window must never take focus: it is shown inactive and resized, moved and rebuilt without activation.
- Vibrancy and rounded corners are fixed at window creation, so theme and corner changes rebuild the window.
- The window size is ignored while a drag runs.

**Scale/Scope**: One panel window; tens of sessions; one or more displays.

## Constitution Check

- **I. Glanceable and Out of the Way** ✅ The panel is shown inactive (`showInactive`, `type: 'panel'`) and never steals focus. It rests as a pill or a strip. Hover intent (300 ms rest, 5 px slop) stops passing pointers from opening it. The waiting glow and the counts show what needs action without opening anything. Every option has a default, so a new user needs no settings.
- **II. Light on the Mac** ✅ with justified costs. Animations use transform and opacity only, and the glow settles after 20 s. The drag timer exists only during a drag. Settings changes are applied in place. Two costs are recorded under Complexity Tracking.
- **III. Local-First and Private** ✅ Only the app's own `settings.json` is written. The panel shows local data only.
- **IV. Fragile Sources Are Contained** ✅ No undocumented upstream format is read here. The macOS behaviours it relies on (the Dock inset, the window level, larger-than-screen windows) are named in the spec's Assumptions. A missing Dock or display falls back to the slider size and the default position.
- **V. Tested Core** ⚠️ Pure placement logic is not covered by tests: shape from edges, Dock thickness from the inset, the pill scale. See Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-panel-and-pill/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── main/
│   ├── panel.ts            # Panel window: creation, level, snap, drag, Dock size, content sizing
│   └── index.ts            # creates the Panel, applies panel settings, IPC for size/drag, second-instance
├── preload/
│   └── index.ts            # setSize, dragStart, dragEnd, onPanelState, showMenu
├── shared/
│   └── types.ts            # PanelState, Edge, Orientation, Theme, COMPACT_SCALE, HOVER_DELAY, defaults
└── renderer/
    └── src/
        ├── main.tsx        # one bundle: panel, switcher or settings by URL hash
        ├── App.tsx         # pill vs panel vs strip, hover intent, click vs drag, size reporting
        ├── Pill.tsx        # resting pill: gauges, counts, waiting peek, glow
        ├── CompactSize.tsx # pill thickness per theme and scale, Dock matching
        ├── VerticalPanel.tsx
        ├── Strip.tsx       # chips, segments, ticker, drawer
        ├── parts.tsx       # limit bars, rows, session detail, totals (content owned by 001/004/005)
        ├── icons.tsx       # status icons, ring gauge, header icons
        ├── format.ts       # grouping, ages, labels
        ├── styles.css      # themes, pill, strip, animations
        └── settings/
            └── PanelPage.tsx  # Settings › Panel, with live pill preview
```

**Structure Decision**: Placement and window behaviour live in `src/main/panel.ts`, because only the
main process can move windows and read displays. What is drawn lives in the renderer. The two
exchange only the content size, drag start and end, and `PanelState`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Panel renderer runs with `backgroundThrottling: false` (II) | The same renderer draws the menu-bar icon frames (003), which must keep animating while the panel is hidden | A throttled renderer would freeze the menu-bar icon whenever the panel is hidden |
| A 16 ms interval moves the window during a drag (II) | Moving the window from the main process keeps hover and clicks working everywhere on the panel | The timer exists only between drag start and drop, so it costs nothing at rest |
| No unit tests for placement logic (V) | `orientationForEdges`, `dockSize` and `compactScale` are small and live next to Electron calls | Not justified long-term: moving them to `src/shared` or `src/core` with Vitest tests is the open follow-up |
