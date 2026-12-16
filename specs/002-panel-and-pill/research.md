# Research: Panel and pill

This file replaces `docs/design-options.md`. It keeps every alternative that was built and tried,
so the app can switch or come back to one, and adds the decisions recorded in code comments and
commit messages. Everything below is still in the code and selectable in the settings window unless
marked otherwise.

Some sections belong to other features but are kept here whole, because this file carries over the
original design notes: the crab dances and menu-bar icons are owned by
[003-menu-bar-icon](../003-menu-bar-icon/spec.md), the features list by
[001-session-tracking](../001-session-tracking/spec.md), [004-plan-limits](../004-plan-limits/spec.md)
and [007-quick-switcher](../007-quick-switcher/spec.md).

## Design options (carried over from docs/design-options.md)

### Crab dances (Settings › Menu bar) — owned by 003-menu-bar-icon

What the crab does while sessions run. Chosen default: **Walkabout** (calm, reads as "working").
Code: `src/renderer/src/crab.ts` (`DANCES`).

| Dance | Movement | Notes |
| --- | --- | --- |
| Walkabout (`walk`) | Strolls back and forth across the icon, pupils looking where it goes, legs stepping every frame | Default |
| Scuttle (`scuttle`) | One-pixel side-to-side shuffle, legs stepping in pairs | Most subtle; the first version |
| Disco (`disco`) | Bounces to the beat, one claw up and the other down, eyes following | Most "dancey", very readable at 18 px |
| Clap (`clap`) | Claps above its head, dipping and squinting on each clap | Very visible, a bit busy |
| Jump (`jump`) | Squash, hop with legs dangling, squash on landing | A low hop: a higher jump pushed the claws out of the icon |
| Shimmy (`shimmy`) | The body wobbles row by row like a wave, claws and legs alternating | Playful, slightly noisy at small size |
| Pinch (`pinch`) | Pincers snap open and shut in turn, eyes look at the open one | Has real two-pronged pincers |

In every dance, a session that waits for you while others run makes the crab raise both claws and
widen its eyes. With nothing running: asleep ("z") with nothing waiting, or puzzled ("?") when a
session waits.

### Menu-bar icons (Settings › Menu bar) — owned by 003-menu-bar-icon

Crab (default), octopus (same moods, with tentacles), heartbeat line, twin limit rings, spark, signal
bars, or text only. All are template images so macOS tints them like its own icons. A coloured
(orange) waiting accent was dropped: it can't be tinted, so it came out white on a light menu bar.

### Panel looks (Settings › Panel)

- **Themes:** Glass (native vibrancy) or Terminal HUD.
- **Horizontal layouts:** chips with a detail drawer (default), status segments, or a thin ticker.
- **Rows:** comfortable (two lines) or compact (one line).
- **Corners:** macOS rounded (default) or square.
- **Placement:** gap to the screen edge 0/4/8 px, and snap over a side Dock.

### Features (Settings › General and Usage)

Pace forecast (Usage), pending question with snooze, time sessions waited on you, quick switcher on
⌃⌥C (General). All on by default; switch any off to compare.

## Decisions

### Theme: Glass by default, Terminal HUD as the alternative

- **Decision**: Glass, a translucent native material ("popover" vibrancy) that follows macOS light
  and dark mode, is the default. Terminal HUD (dark, monospaced, glyphs instead of icons) is kept as
  a denser alternative.
- **Rationale**: Glass looks like part of macOS and adapts to the user's appearance setting; some
  people prefer a denser, terminal-like look next to their terminals.
- **Alternatives considered**: Both were built and tried; both are kept, with Glass as the default.
- **Consequence**: vibrancy and transparency are fixed when a window is created, so a theme change
  rebuilds the window (`Panel.setTheme`). The same holds for square corners.

### Horizontal layout: chips with a detail drawer

- **Decision**: At the top or bottom edge the panel becomes a strip; the default style is chips with
  a detail drawer.
- **Rationale**: Chips show every active session by name in a single line, and the drawer gives the
  details only on demand.
- **Alternatives considered**: Status segments (counts per status, waiting titles in one segment)
  and a thin ticker (one line, no drawer). Both kept as options.

### Rows: two lines by default

- **Decision**: Comfortable (two-line) rows by default; compact (one-line) rows as an option.
- **Rationale**: Two lines leave room for project, source, age and the pending question; one line
  fits more sessions.
- **Alternatives considered**: Compact one-line rows, kept as an option.

### Corners, gap and the Dock

- **Decision**: macOS rounded corners, no gap, and snapping over a side Dock by default.
- **Rationale**: A panel flush with the screen edge wastes no space. Over the Dock, the panel can sit
  in a corner even when the Dock is on that side.
- **Alternatives considered**: Square corners; a 4 or 8 px gap; stopping at the Dock (the work area).
  All kept as options.
- **How**: the snap area is the whole screen below the menu bar when snapping over the Dock
  (`Panel.area`). `enableLargerThanScreen` stops AppKit from pushing the window off the Dock.

### Window level above the Dock

- **Decision**: The panel uses the menu-bar extras' window level ("status") when always on top.
- **Rationale**: The Dock covers "floating" windows; "status" is above the Dock and still below menus
  and notifications.
- **Alternatives considered**: The "floating" level, which the Dock covers.

### Dragging in the main process

- **Decision**: The renderer only says when a drag starts and ends; the main process moves the window
  by following the cursor every 16 ms and snaps on release.
- **Rationale**: Hover and clicks keep working everywhere on the panel; there is no drag region that
  swallows them. A press only becomes a drag after 4 px of movement, so a plain click still reaches
  its button.
- **Alternatives considered**: None recorded; the `Panel` class comment gives keeping hover and
  clicks working as the reason for moving the window from the main process.

### Pill opens on hover intent, not on contact

- **Decision**: The pill opens only once the pointer has rested on it for a short delay, 0.3 s by
  default. Movement of more than 5 px starts the wait again. A click opens it at once. The delay is
  a slider from instant to 1 s (commit "Pill: open when the pointer rests on it, not when it passes
  by").
- **Rationale**: A pill at the screen edge, often next to the Dock, is crossed by the pointer all day.
  Opening on contact covered windows every time the pointer passed by or slid along the pill towards
  the Dock.
- **Alternatives considered**: Expanding the moment the pointer touched the pill (the original
  behaviour, still available by setting the delay to 0).

### Pill size follows the Dock

- **Decision**: By default the pill's thickness matches the Dock's, read from the room macOS keeps
  for the Dock (the inset between the display's bounds and its work area); a slider sets the size
  otherwise (commit "Pill: match the Dock's size, or pick one with a slider").
- **Rationale**: Lined up with the Dock's icons the pill looks like part of macOS, and it follows when
  the Dock is resized, moved or hidden. The whole pill scales together (`zoom`), so rings and text
  stay in proportion.
- **Alternatives considered**: A fixed size only. An inset under 16 px is ignored, because an
  auto-hidden Dock leaves a 4 px strip that is not a Dock.
- **History**: the size control first lived in a "Compact size" section opened from a sliders button
  in the panel header and the strip. It moved to Settings › Panel when the settings window arrived
  (commit "Settings: a settings window, a slim menu and a setup guide").

### Cheap animations

- **Decision**: Every animation changes only the transform or opacity of an HTML element of its own.
  The running spinner is a rotating border, the "!" an HTML dot that fades, and the waiting glow is a
  fixed ring with a second ring that fades in and out and holds still after 20 seconds (commit
  "Performance: cheaper animations and lighter, rarer limit probes").
- **Rationale**: The panel and its GPU process used about half a CPU core while sessions ran or
  waited. The glow animated a blurred box-shadow and the status icons animated SVG parts; Chromium
  repaints the translucent window on every frame for both. After the change: about 16 % of a core
  instead of 52 %, measured on the installed app.
- **Alternatives considered**: Animated box-shadow glow and animated SVG icons (the previous
  version, removed).

### A soft glow instead of a crisp ring on Glass

- **Decision**: In the Glass theme the waiting ring is a soft inner glow along the window's edges.
- **Rationale**: macOS clips glass windows to its own corner radius, which a crisp ring could never
  match; a blur fades into whatever corner shape it gets.
- **Alternatives considered**: A crisp 1.5 px ring, still used in the Terminal theme.

### One renderer bundle, never throttled

- **Decision**: The same renderer bundle serves the panel, the quick switcher and the settings window,
  chosen by the URL hash. The panel's renderer is not throttled in the background.
- **Rationale**: The panel's renderer also draws the menu-bar icon (see 003), which must keep animating
  while the panel is hidden.
- **Alternatives considered**: None recorded. The cost is justified in the plan's Complexity Tracking.
