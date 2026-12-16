# Feature Specification: Panel and pill

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Show all my sessions in a small always-on-top panel at the edge of the screen that never steals focus. At rest it should shrink to a pill that opens when I rest the pointer on it, and I want to drag it to any edge or corner, have it turn into a strip at the top or bottom, and match the Dock's size."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See every session at the screen edge without leaving my work (Priority: P1)

A developer runs several Claude Code and Codex sessions. A small panel stays on top of every window, on every desktop and over full-screen apps, at the edge of the screen. It lists the sessions grouped as Needs input, Running and Finished, with the plan limits above them and the totals below. It never takes keyboard focus: typing in the terminal or editor carries on while the panel appears, grows, shrinks or moves.

**Why this priority**: This is the product. Without a panel that is always visible and never in the way, nothing else matters.

**Independent Test**: Start the app with two sessions running and one waiting. The panel appears at the top-right corner of the main display, above other windows, with the three groups. Keep typing in another app while the panel updates; no keystroke is lost.

**Acceptance Scenarios**:

1. **Given** a fresh install, **When** the app starts, **Then** the panel appears in the top-right corner of the main display, snapped to the top and right edges, in vertical layout.
2. **Given** the user is typing in a terminal, **When** the panel shows, expands, collapses or snaps, **Then** the terminal keeps keyboard focus.
3. **Given** "Always on top" is on (default), **When** another window or the Dock overlaps the panel's position, **Then** the panel stays above it.
4. **Given** the user switches to another desktop Space or a full-screen app, **When** they look at the screen edge, **Then** the panel is there too.
5. **Given** no sessions exist, **When** the panel is expanded, **Then** it says "No sessions running".

---

### User Story 2 - The panel rests as a pill and opens only on purpose (Priority: P1)

At rest the panel shrinks to a small pill with the limit gauges and three counts: needs input, running, finished. Resting the pointer on the pill for a moment opens the full panel; a pointer that only passes over it, or slides along it on the way to the Dock, leaves it closed. A click opens it at once. Moving the pointer away closes it again after a short grace period. When a session starts waiting, the pill glows so it is noticed without opening anything.

**Why this priority**: The panel must cost almost no screen space and never open by accident; this is what makes "always on top" acceptable all day.

**Independent Test**: With "Rest as a pill, expand on hover" on, sweep the pointer across the pill without stopping: it stays a pill. Rest the pointer on it: after 0.3 s it opens. Move away: it closes 0.6 s later.

**Acceptance Scenarios**:

1. **Given** the pill is at rest and the hover delay is 300 ms, **When** the pointer rests on it (moving no more than 5 px) for 300 ms, **Then** the full panel opens.
2. **Given** the pill is at rest, **When** the pointer keeps moving across it by more than 5 px at a time, **Then** the wait restarts on every such move and the pill does not open.
3. **Given** the pill is at rest, **When** the user clicks it, **Then** the full panel opens at once.
4. **Given** the panel is open because of hover, **When** the pointer leaves, **Then** it returns to the pill 600 ms later, unless the pointer comes back first.
5. **Given** a session starts waiting for input and is not snoozed, **When** the user looks at the pill, **Then** it shows an amber ring that pulses at first and holds still once the newest wait is more than 20 seconds old (checked on the panel's 15-second clock, so the pulse stops 20 to 35 seconds after the wait began).
6. **Given** the hover delay is set to 0, **When** the pointer touches the pill, **Then** it opens immediately.
7. **Given** "Rest as a pill" is off, **When** the pointer is anywhere, **Then** the full panel is always shown.

---

### User Story 3 - Drag the panel to any edge or corner (Priority: P2)

The user drags the panel from anywhere on it. Released near a screen edge it snaps flush to that edge; released near a corner it snaps to both edges. On the left or right side it stands upright as a column; at the top or bottom it becomes a horizontal strip. The position is remembered across restarts.

**Why this priority**: People keep their screens differently; the panel must sit where it does not cover their work.

**Independent Test**: Drag the panel to the bottom edge and release: it becomes a strip flush with the bottom. Drag it to the left edge: it becomes a column. Quit and relaunch: it comes back where it was left.

**Acceptance Scenarios**:

1. **Given** the panel is anywhere, **When** the user presses on it and moves more than 4 px, **Then** a drag starts and the panel follows the pointer.
2. **Given** a drag, **When** the panel is released with an edge within 28 px of the screen area's edge, **Then** it snaps to that edge, at the chosen gap.
3. **Given** layout is Auto, **When** the panel snaps to exactly one side edge, **Then** it shows as a vertical column; **When** it snaps to exactly the top or bottom edge, **Then** it shows as a horizontal strip.
4. **Given** layout is Auto, **When** the panel snaps to a corner or is released away from every edge, **Then** it keeps its current shape.
5. **Given** a drag ends, **When** the user releases the pointer, **Then** no click is delivered to the button under the pointer.
6. **Given** the panel was left on an edge, **When** the app restarts, **Then** it returns to the same display, position, edges and shape.

---

### User Story 4 - The pill matches the Dock (Priority: P3)

While the Dock is showing, the pill takes the Dock's thickness, so it lines up with the Dock's icons and follows when the Dock is resized, moved or hidden. People who prefer a fixed size switch matching off and set the size with a slider, watching the real pill and a preview change as they drag.

**Why this priority**: A pill that lines up with the Dock looks like part of macOS; a pill of the wrong size looks foreign. Useful, but the panel works without it.

**Independent Test**: Resize the Dock in System Settings: the pill's thickness follows. Hide the Dock: the pill falls back to the slider's size.

**Acceptance Scenarios**:

1. **Given** "Match the Dock's size" is on and the Dock shows, **When** the Dock is resized, **Then** the pill's width (vertical) or height (horizontal) equals the Dock's thickness.
2. **Given** the Dock auto-hides, **When** the pill is drawn, **Then** it uses the slider's size and Settings says "The Dock is hidden, so the size below is used".
3. **Given** matching is off, **When** the user drags the Pill size slider, **Then** the pill on screen and the preview in Settings change size as the slider moves, between 0.6 and 1.8 times the base size.

---

### User Story 5 - Make it look right for me (Priority: P3)

The user picks a theme (Glass, which follows macOS light and dark mode, or Terminal HUD), one- or two-line rows, the strip style used at the top or bottom (chips with details, status segments, thin ticker), square or rounded corners, a gap to the screen edge, and whether the panel may sit over a side Dock.

**Why this priority**: Defaults suit most people; these options exist where people reasonably differ.

**Independent Test**: In Settings › Panel switch to Terminal HUD: the panel turns monospaced and dark in place. Set the gap to 8 px: a snapped panel moves 8 px away from its edges at once.

**Acceptance Scenarios**:

1. **Given** the Glass theme, **When** macOS switches between light and dark mode, **Then** the panel's colours follow.
2. **Given** any panel setting changes, **When** the user changes it in Settings, **Then** the panel shows the change at once, without a restart.
3. **Given** "Snap over the Dock" is on (default), **When** the panel is snapped to the side where the Dock is, **Then** it sits flush with the screen edge, over the Dock; **When** it is off, **Then** it stops at the Dock.
4. **Given** the strip style is "Chips with details", **When** the pointer rests on a session chip, **Then** a drawer opens with that session's details and actions.

### Edge Cases

- The saved position lies outside the saved display's area (display disconnected, resolution changed): the panel starts at the top-right corner of the main display, then is snapped to its saved edges there once it has painted. Only with no saved position does it start snapped to the top and right edges.
- The Dock leaves an inset under 16 px (an auto-hidden Dock leaves about 4 px): it counts as no Dock, and the pill uses the slider's size.
- The Dock is moved to another side or the panel is dragged to another display: the Dock thickness is read again for the panel's display.
- The header's "Horizontal" button or the strip's "Vertical" button sets the layout to Horizontal or Vertical (not Auto), so the panel keeps that shape on any edge until Layout is set back to Auto.
- Layout is forced to Horizontal while the panel sits on a side edge: it shows as a strip on that side.
- The window size does not change while a drag is in progress. A pill that is dragged switches to the full layout inside the pill-sized window, so the content is clipped until the drop; the panel resizes once its content changes after the drop.
- Released away from every edge, the panel floats where it was dropped; when its content changes size it grows towards the middle of the screen (FR-003).
- The panel's content is taller or wider than the screen area: it is capped at the area's size minus twice the gap, and the session list scrolls.
- The theme or the corner style changes: the window is rebuilt in place, keeping its position.
- The gap or "Snap over the Dock" changed while the app was not running: the saved snap is re-applied once the panel has painted.
- "Hide panel" in the menu hides it completely; it comes back from the menu, the panel shortcut or launching the app again.
- Launching the app a second time does not start a second copy; it shows the panel and expands it.
- Once forced open (panel shortcut or second launch), the panel stays expanded when the pointer leaves, until the panel shortcut switches it back to the pill.
- Both usage providers are off: the pill shows only the counts, with no gauges and no separator.
- Every session is snoozed or quiet: the pill shows "·" (vertical) or "quiet" (horizontal) instead of counts.

## Requirements *(mandatory)*

### Functional Requirements

**Window**

- **FR-001**: The panel MUST be shown without taking keyboard focus, MUST NOT appear in the Dock or the app switcher, and MUST appear on every desktop Space, including over full-screen apps.
- **FR-002**: While "Always on top" is on (default: on) the panel MUST stay above normal windows and above the Dock, but below menus and notifications.
- **FR-003**: The panel MUST size itself to its content, at least 20 × 20 px and at most the screen area's width and height minus twice the gap. When it resizes it MUST keep the edges it is snapped to fixed; when it is not snapped on an axis, the side facing the nearer screen edge (judged by the panel's centre) MUST stay fixed, so it grows towards the middle of the screen.
- **FR-004**: On first launch the panel MUST appear in the top-right corner of the main display, snapped to the top and right edges, in vertical layout.
- **FR-005**: After every drag the system MUST remember the display, position, edges and shape, and restore them at the next launch. When the saved position no longer lies inside that display's area (or the main display's, when that display is gone), the panel MUST start at the top-right corner of the main display and then snap to the saved edges there.
- **FR-006**: Launching the app while it already runs MUST show the panel and expand it instead of starting a second copy.

**Drag and snap**

- **FR-007**: A press on any part of the panel that moves more than 4 px MUST start a drag; a press that moves less MUST reach the control under it as a normal click. The release that ends a drag MUST NOT count as a click.
- **FR-008**: During a drag the panel MUST follow the pointer about 60 times a second (every 16 ms) and MUST NOT collapse or resize; the window keeps its size until the drop.
- **FR-009**: On release, for each axis, the system MUST snap the panel to an edge whose distance is 28 px or less (left before right, top before bottom), leaving the chosen gap. Snapping on both axes MUST put the panel in that corner. A panel released farther than 28 px from every edge MUST stay where it was dropped.
- **FR-010**: The gap to the screen edge MUST be one of 0 (default), 4 or 8 px. Changing it MUST move a snapped panel at once.
- **FR-011**: With "Snap over the Dock" on (default), the area the panel snaps to and stays within MUST be the whole screen below the menu bar, overlapping the Dock. With it off, the area MUST be the work area that macOS leaves free of the Dock.

**Shape**

- **FR-012**: Layout MUST be one of Auto (default), Vertical or Horizontal. In Auto, snapping to exactly one side edge MUST give the vertical panel, snapping to exactly the top or bottom edge MUST give the horizontal strip, and a corner or no edge MUST keep the current shape.
- **FR-013**: The vertical panel's header MUST offer a button that switches the layout to Horizontal, and the strip MUST offer a button that switches it to Vertical.

**Pill and hover**

- **FR-014**: With "Rest as a pill, expand on hover" on (default), the panel MUST show the pill unless the pointer has opened it, a drag is in progress, or the full panel was forced open by the panel shortcut (or the main shortcut while the quick switcher is off, see [007-quick-switcher](../007-quick-switcher/spec.md)) or by a second launch. The menu's "Show panel" and "Hide panel" only show or hide the window and do not force it open. With it off, the full panel MUST always show.
- **FR-015**: The pill MUST open after the pointer has rested on it for the hover delay: 300 ms by default, adjustable from 0 to 1000 ms in steps of 50 ms. Pointer movement of more than 5 px MUST restart the wait; leaving the pill MUST cancel it; a delay of 0 MUST open the pill as soon as the pointer touches it.
- **FR-016**: A click on the resting pill MUST open the full panel at once.
- **FR-017**: When the pointer leaves the panel opened by hover, the panel MUST return to the pill 600 ms later unless the pointer comes back first. It MUST NOT collapse during a drag.
- **FR-018**: The pill MUST show one gauge per displayed plan limit (which limits, and their colour levels, are defined in [004-plan-limits](../004-plan-limits/spec.md) and [008-codex](../008-codex/spec.md)), a separator when there are gauges, and the counts of sessions that need input (not snoozed), are running and have finished, each only when it is above zero. With no counts it MUST show "·" when vertical and "quiet" when horizontal.
- **FR-019**: In the Glass theme the gauges MUST be rings (28 px vertical, 22 px horizontal, before scaling); in the Terminal theme they MUST be percentages. Whenever a Codex gauge shows (with or without Claude), each gauge MUST be labelled with its provider and period.
- **FR-020**: The horizontal pill MUST also show the newest session that needs input (not snoozed): its title and "needs input · <age>"; clicking it MUST open that session.
- **FR-021**: While at least one session needs input and is not snoozed, the pill MUST show an amber ring; the ring MUST pulse while the newest such wait is at most 20 seconds old and hold still after that. The age is checked on the panel's 15-second clock (FR-036), so the pulse stops 20 to 35 seconds after the wait began.
- **FR-022**: The vertical panel's header MUST have a pin button that toggles "Rest as a pill", and a menu button that opens the same menu as the menu-bar icon (see [003-menu-bar-icon](../003-menu-bar-icon/spec.md)).

**Pill size**

- **FR-023**: With "Match the Dock's size" on (default) and a Dock showing on the panel's display, the pill's thickness (its width when vertical, its height when horizontal) MUST equal the Dock's thickness, taken as the room macOS keeps for the Dock at the left, right or bottom of that display. An inset under 16 px MUST count as no Dock.
- **FR-024**: The system MUST re-read the Dock's thickness when the display's layout changes (Dock resized, moved or hidden), when a display is removed, and after every drag.
- **FR-025**: Otherwise the pill MUST use the size scale (default 1, range 0.6 to 1.8) applied to the base thickness: Glass 44 px vertical and 32 px horizontal, Terminal 40 px vertical and 26 px horizontal. The whole pill (size, padding, gaps, rings and text) MUST scale together.
- **FR-026**: Settings › Panel MUST offer the slider in whole pixels between the base thickness × 0.6 and × 1.8, disabled while the pill follows the Dock, show the current Dock thickness or that the Dock is hidden, and show a live preview of the pill next to it.

**Expanded panel and strip**

- **FR-027**: The vertical panel MUST be 300 px wide and show, in order: the header, the limit bars (see 004 and 008), the Needs input, Running and Finished groups with their counts (empty groups left out), a row "N idle · M ended today" that expands to list those sessions, and the totals (see [005-token-usage](../005-token-usage/spec.md) and [001-session-tracking](../001-session-tracking/spec.md)). Row content is defined in 001.
- **FR-028**: The strip MUST support three styles, set under "Strip style" (default: Chips with details):
  - **Chips with details**: compact limit bars, one chip per session that needs input, runs or has finished (title and age), "All quiet" when there are none, and "+N idle". Resting on a chip MUST open a drawer with that session's details and its actions (Open session, Dismiss when finished, Snooze or Wake when waiting); resting on "+N idle" MUST open a drawer listing the idle and ended sessions.
  - **Status segments**: compact limit bars, a "needs input" segment listing the waiting sessions' titles and ages (clicking it opens the first one; "nothing needs you" when empty), and "running", "done" and "idle" segments with counts that open a drawer listing their sessions.
  - **Thin ticker**: one line with each limit's period, percentage and reset, then one item per active session (clicking opens it) and "+N" for quiet sessions; no drawer.
- **FR-029**: The drawer MUST open below the strip, or above it when the strip is snapped to the bottom edge, be at most 320 px tall with scrolling, and close when the pointer leaves the strip.
- **FR-030**: The strip MUST be no wider than the screen area allows (FR-003).

**Looks**

- **FR-031**: Theme MUST be Glass (default: translucent native material that follows macOS light and dark mode) or Terminal HUD (dark, monospaced, status shown as `!`, `▶`, `✓` and `·`, group titles such as `// NEEDS INPUT`, and the counts in the header).
- **FR-032**: Rows MUST be Two lines (default) or One line (see 001 for what each row shows).
- **FR-033**: Corners MUST be macOS rounded (default) or square.
- **FR-034**: Every setting in this spec MUST take effect immediately and be saved (see [009-settings-and-setup](../009-settings-and-setup/spec.md)).

**Cost**

- **FR-035**: Panel animations MUST change only the transform or opacity of plain HTML elements: the running spinner turns once per second (a dotted, fainter spinner once per 2.4 s for sessions with only background work, see [011-background-tasks](../011-background-tasks/spec.md)), the waiting mark pulses over 1.6 s, the pill's ring fades in and out over 1.6 s and stops as FR-021 says, and snoozed rows do not pulse.
- **FR-036**: Ages and other relative times in the panel MUST refresh every 15 seconds without waiting for new data.

### Key Entities

- **Panel state**: where the panel is and how it is drawn. Shape (vertical or horizontal), the screen edges it is snapped to (none, one, or two for a corner), the largest size it may grow to on its display, whether the full panel was forced open, and the Dock's thickness on that display (or none). Owned by the main process and sent to the panel and the settings window.
- **Saved position**: the display, top-left point, edges and shape after the last drag. Stored with the settings.
- **Panel settings**: theme, layout, strip style, row density, rest as pill, hover delay, always on top, gap, snap over Dock, square corners, match Dock size, pill scale. See [data-model.md](./data-model.md).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A pointer that crosses the pill without pausing for the hover delay never opens it; a pointer that rests on it for 0.3 s (default) always does.
- **SC-002**: No keystroke typed into another app is lost or redirected while the panel shows, expands, collapses, resizes or snaps.
- **SC-003**: A panel released within 28 px of an edge ends flush with that edge (plus the chosen gap) in a single step, and returns to the same place after a restart.
- **SC-004**: With "Match the Dock's size" on, the pill's thickness equals the Dock's thickness to the pixel after the Dock is resized, without restarting the app.
- **SC-005**: A change in session status reaches the pill within 2 seconds (the session poll runs every 1.5 s, see 001).
- **SC-006**: While sessions run or wait, the panel and its GPU process together use about a sixth of one CPU core (measured at 16 % of a core on the installed app, down from 52 % before the animations were made cheap).
- **SC-007**: A new user gets a working panel in the top-right corner with no settings changed.

## Assumptions

- The panel shows data that other features produce: sessions and their status (001), limits (004, 008), tokens (005), background work (011). This spec owns where and how that data is drawn, not what it is.
- The menu reached from the panel's menu button is the menu-bar menu, specified in 003.
- The shortcut that toggles the full panel and the quick switcher are specified in 007.
- One position is remembered, for the display the panel was last dropped on.
- Fragile sources (constitution IV): this feature reads no undocumented Claude or Codex format. It relies on macOS behaviour that Apple does not promise:
  - The Dock's thickness is inferred from the difference between a display's bounds and its work area; an auto-hidden Dock leaves a small inset that is treated as no Dock.
  - The "status" window level keeps the panel above the Dock and below menus and notifications.
  - Allowing the window to extend past the screen stops macOS from pushing a panel off the Dock, so it can sit flush in a corner over the Dock.
  - macOS clips translucent ("vibrancy") windows to its own corner radius.
