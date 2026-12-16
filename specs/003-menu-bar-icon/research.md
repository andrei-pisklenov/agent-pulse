# Research: Menu-bar icon

The full table of crab dances and the list of menu-bar icons, carried over from the original design
notes, are in [002-panel-and-pill/research.md](../002-panel-and-pill/research.md#design-options-carried-over-from-docsdesign-optionsmd).
This file records the decisions specific to the menu-bar icon.

## Default dance: Walkabout

- **Decision**: The crab walks back and forth across the icon by default.
- **Rationale**: Calm, and reads as "working".
- **Alternatives considered**: Scuttle (the first version, most subtle), Disco, Clap, Jump, Shimmy and
  Pinch. All kept as choices; see the table in 002's research.

## Template images only

- **Decision**: Every icon is a template image: only its shape is drawn, and macOS tints it to match
  the menu bar, like its own icons.
- **Rationale**: The icon must read on light and dark menu bars and over any wallpaper.
- **Alternatives considered**: A coloured (orange) waiting accent. Dropped: it can't be tinted, so it
  came out white on a light menu bar.

## No "near a limit" sweat drop

- **Decision**: The crab and the octopus have no mark for a limit that is nearly used up. The menu
  opens with the 5-hour and weekly limits and their resets instead (commit "Menu bar: drop the sweat
  drop, show limits in the menu").
- **Rationale**: The sweat drop looked like a speck of dust on the screen. Limits in the menu stay one
  click away when the panel is hidden.
- **Alternatives considered**: The sweat drop on both animals (removed).

## The animation frame survives count changes

- **Decision**: The frame counter lives outside the effect that schedules the animation (a React ref).
- **Rationale**: When it lived inside the effect, every change to the counts or a limit percentage
  restarted the animation at frame 0, and the walking crab snapped back to the left edge several times
  a minute with many sessions open (commit "Menu bar: keep the animation going when session counts
  change").
- **Alternatives considered**: Restarting the animation on every mood change (the previous
  behaviour).

## Frames drawn once, sleeping at 2 fps

- **Decision**: Each frame is drawn once in the renderer and cached as a PNG (a loop of 240 steps,
  at most 480 cached). The main process decodes each PNG once and caches up to 500 images. A frame
  identical to the last one is not sent. The sleeping crab and octopus tick at 2 fps and step four
  frames at a time, so they move at the same pace as at 8 fps (commit "Performance: cheaper animations
  and lighter, rarer limit probes").
- **Rationale**: The icon animates all day; redrawing and decoding every frame cost CPU for nothing,
  and a sleeping animal needs few frames.
- **Alternatives considered**: Drawing and decoding every frame at 8 fps (the previous behaviour).

## A full-size running mark

- **Decision**: The running mark is `▶` with a text-style variation selector.
- **Rationale**: `▸` is too small in the menu-bar font; the selector forces the text style, so the
  triangle is drawn like the other marks.
- **Alternatives considered**: `▸` (too small).

## A slim menu, settings in their own window

- **Decision**: The menu keeps the limits, the sessions that need attention, Hide panel, Rest as pill,
  Always on top, Refresh limits, Settings and Quit; every other option moved to the settings window
  (commit "Settings: a settings window, a slim menu and a setup guide").
- **Rationale**: The menu had grown into six submenus of options.
- **Alternatives considered**: Options in submenus of the menu-bar menu (the previous design; see
  [009-settings-and-setup/research.md](../009-settings-and-setup/research.md)).
