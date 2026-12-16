# Feature Specification: Menu-bar icon

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Put an icon in the menu bar that tells me at a glance how many sessions need me, are running and have finished: a pixel crab that sleeps, gets puzzled, dances and waves, or a calmer icon if I prefer. Clicking it should open a short menu with my limits, the sessions that matter and Settings."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Counts in the menu bar (Priority: P1)

Even with the panel hidden, the menu bar shows how many sessions need input, are running and have finished, as `!1 ▶2 ✓1` next to the icon. Counts that are zero are left out. Optionally the 5-hour limit percentage is added.

**Why this priority**: The menu bar is the one place that is always visible, also over full-screen apps where the panel may not be wanted.

**Independent Test**: With one session waiting, two running and one finished, the menu bar reads `!1 ▶2 ✓1` next to the icon. Snooze the waiting one: `!1` disappears.

**Acceptance Scenarios**:

1. **Given** text "Counts" (default), **When** sessions need input, run and have finished, **Then** the menu bar shows `!N`, `▶N` and `✓N` in that order, each only when N is above zero.
2. **Given** a waiting session is snoozed, **When** the menu bar is updated, **Then** it is not counted under `!`.
3. **Given** text "Counts + 5-hour %", **When** a limit is known, **Then** the percentage follows the counts, preferring the 5-hour window.
4. **Given** text "Nothing", **When** sessions change, **Then** only the icon shows.

---

### User Story 2 - A crab whose mood says what is going on (Priority: P1)

The default icon is a pixel crab. It sleeps (a rising and falling "Z") when nothing runs or waits, looks puzzled (wide eyes and a bobbing "?") when a session waits and nothing runs, dances while sessions run, and raises both claws with wide eyes when a session waits while others run. The user picks one of seven dances; Walkabout is the default.

**Why this priority**: The mood is readable from across the screen without reading numbers; the crab is the app's face.

**Independent Test**: Start a session: the crab starts walking. Let it ask a question while another runs: the crab raises its claws. Stop everything: the crab falls asleep.

**Acceptance Scenarios**:

1. **Given** nothing runs and nothing waits, **When** the user looks at the menu bar, **Then** the crab sleeps, legs tucked and eyes closed, with a "Z" above it.
2. **Given** a session waits and none run, **When** the user looks, **Then** the crab is awake with wide eyes and a bobbing "?".
3. **Given** sessions run, **When** the user looks, **Then** the crab performs the chosen dance.
4. **Given** sessions run and one waits, **When** the user looks, **Then** the crab raises both claws in turn with wide eyes.
5. **Given** the session counts change while the crab dances, **When** the icon updates, **Then** the dance carries on without jumping back to its first frame.

---

### User Story 3 - A short menu from the icon (Priority: P2)

Clicking the icon (left or right click) opens a short menu: a sign-in line when Claude Code is signed out, a "Finish setup" line when setup needs the user, the plan limits with their resets, up to eight sessions that need input, run or have finished, a few quick switches, Refresh limits, Settings and Quit.

**Why this priority**: It keeps limits and sessions one click away when the panel is hidden, and it is the way into Settings.

**Independent Test**: Click the icon: the menu lists the 5-hour and weekly limits with reset times, then the active sessions; click a session to open it.

**Acceptance Scenarios**:

1. **Given** limits are known, **When** the menu opens, **Then** each limit shows as a greyed line such as "5-hour limit  42% · resets in 2h 10m".
2. **Given** a session needs input and "Show what waiting sessions ask" is on, **When** the menu opens, **Then** that session's line shows its question under the title; **When** the user clicks it, **Then** the session opens.
3. **Given** the panel is visible, **When** the user picks "Hide panel", **Then** the panel hides and the item reads "Show panel" next time.
4. **Given** both usage providers are off, **When** the menu opens, **Then** "Refresh limits now" is disabled.

---

### User Story 4 - Pick another icon and preview it (Priority: P3)

People who find the crab too lively pick an octopus, a heartbeat line, twin limit rings, a spark, signal bars or text only, in Settings › Menu bar. A live preview of the menu bar plays the chosen icon at work, with the text that will sit next to it.

**Why this priority**: The crab is the default for most; alternatives exist because people differ.

**Independent Test**: In Settings › Menu bar pick "Limit rings": the menu bar and the preview switch to two rings at once.

**Acceptance Scenarios**:

1. **Given** Settings › Menu bar is open, **When** the user picks an icon, **Then** the menu-bar icon and the preview change at once.
2. **Given** the crab is chosen, **When** the user picks a dance, **Then** the preview plays it even if no session runs.
3. **Given** another icon is chosen, **When** the page shows, **Then** the dance choice is hidden.
4. **Given** "Text only" is chosen, **When** the menu bar updates, **Then** a "◆" mark is shown instead of a picture, followed by the counts and the limit percentage.

### Edge Cases

- In macOS dark or light menu bars, every icon takes the menu bar's own colour (template images); no icon uses a fixed colour.
- Nothing to show next to the icon (no counts, text "Nothing" or no limit known): the title is empty and only the icon remains.
- Both Claude and Codex limits are shown: the percentage text names each provider ("Claude 42% Codex 10%"); with one provider it is just "42%".
- A provider's 5-hour window is unknown: the first window of that provider that has a value is used.
- The limit rings icon draws the first two gauges: Claude's 5-hour and weekly windows when only Claude is shown, or one Claude and one Codex window when both are (see [008-codex](../008-codex/spec.md)). The signal bars do the same, filled to what is left.
- Claude Code is signed out: the menu starts with "Sign in to Claude Code to see its limits…" (behaviour in [004-plan-limits](../004-plan-limits/spec.md)).
- The last limit refresh failed: the refresh item reads "Refresh limits (last: <error>)".
- A Codex limit error is shown as a greyed line under the limits.
- More than eight sessions need attention: the menu lists the first eight.
- No limits and no sessions: the menu has no limit or session block and no stray separators.

## Requirements *(mandatory)*

### Functional Requirements

**Icon**

- **FR-001**: The menu-bar icon MUST be drawn as a template image (only its shape matters; macOS tints it), 18 pt tall, drawn at 2× (36 px). Widths at 2×: crab 50 px, octopus 50 px, heartbeat 52 px, limit rings 36 px, spark 36 px, signal bars 28 px.
- **FR-002**: The icon MUST be one of: Crab (default), Octopus, Heartbeat, Limit rings, Spark, Signal bars, Text only.
- **FR-003**: The icon's mood MUST come from the sessions: *running* is any session with status running (including those running only background work, see [011-background-tasks](../011-background-tasks/spec.md)); *waiting* is any session that needs input and is not snoozed. Moods: asleep (nothing running, nothing waiting), puzzled (waiting, nothing running), working (running, nothing waiting), waving (running and waiting).
- **FR-004**: The crab MUST show: asleep, body lowered with legs tucked and eyes closed, breathing up and down, with a pixel "Z" rising and falling; puzzled, wide eyes and a bobbing pixel "?"; working, the chosen dance; waving, the chosen dance with both claws raised in turn, eyes wide and the body no lower than at rest.
- **FR-005**: The crab's dance MUST be one of Scuttle, Disco, Clap, Jump, Shimmy, Walkabout (default) and Pinch, as described in [research.md](../002-panel-and-pill/research.md#crab-dances-settings--menu-bar--owned-by-003-menu-bar-icon).
- **FR-006**: The other icons MUST show the moods as follows:
  - Octopus: bobbing and swaying tentacles while running; curled tentacles, closed eyes and a drifting "z" while asleep; a "?" while puzzled; one tentacle waving while waving.
  - Heartbeat: a scrolling pulse line while running or waiting; a flat line otherwise; a pulsing dot while waiting, a solid dot when sessions have finished.
  - Limit rings: two rings filled to the first two limit gauges; a pulsing centre dot while waiting, an orbiting dot while running.
  - Spark: rotating while running, gently pulsing while waiting, dimmed when nothing has run, waited or finished.
  - Signal bars: two bars filled to what is left of the first two limit gauges; no animation.
- **FR-007**: Animated icons MUST run at 8 frames per second. The asleep crab and octopus MUST tick at 2 frames per second, stepping four frames at a time so they move at the same pace. Signal bars and text never animate; limit rings animate only while running or waiting; heartbeat and spark animate while running or waiting; the crab and octopus always animate.
- **FR-008**: A change in counts or limits MUST NOT restart the animation from its first frame.
- **FR-009**: Frames MUST repeat after 240 steps and each distinct frame MUST be drawn and decoded once, then reused; a frame identical to the one shown MUST NOT be sent again.

**Text next to the icon**

- **FR-010**: Text MUST be one of Nothing, Counts (default) and "Counts + 5-hour %". Counts MUST read `!N ▶N ✓N` (needs input not snoozed, running, finished), leaving out zero counts, in monospaced digits.
- **FR-011**: With "Counts + 5-hour %", or whenever the icon is Text only, the text MUST add, per shown provider, the percentage of its 5-hour window if known, else of its first known window; with two providers each percentage MUST be prefixed with the provider's name.
- **FR-012**: With the Text only icon, the text MUST start with "◆" and no picture is shown.

**Menu**

- **FR-013**: A left or right click on the icon MUST open the menu, built fresh each time, with these blocks in order, each followed by a separator when present:
  1. "Sign in to Claude Code to see its limits…" when Claude Code is signed out (see 004).
  2. "Finish setup: 1 thing needs you…" or "Finish setup: N things need you…" when setup has problems; it opens Settings › Setup (the count is defined in [009-settings-and-setup](../009-settings-and-setup/spec.md)).
  3. Greyed limit lines for each shown limit: "5-hour limit", "Weekly limit" (prefixed "Claude " when Codex limits also show), "Codex <window> limit", each with its percentage and "resets in <time>" when the reset is less than 24 hours away or "resets <day time>" otherwise; plus a greyed Codex limit error when there is one.
  4. Up to 8 sessions that are waiting, running or finished, each as its mark (`!`, `▶`, `✓`) and title, with the pending question (when that option is on) or the project underneath; clicking one opens it (see [001-session-tracking](../001-session-tracking/spec.md)). Unlike the counts, this list includes snoozed waiting sessions, still marked `!`.
  5. "Show panel" or "Hide panel" (showing the panel shortcut), "Rest as pill, expand on hover" and "Always on top" checkboxes (see [002-panel-and-pill](../002-panel-and-pill/spec.md)).
  6. "Refresh limits now", or "Refresh limits (last: <error>)" after a failed refresh; disabled when both usage providers are off. "Settings…" (⌘,).
  7. "Quit Agent Pulse" (⌘Q).
- **FR-014**: The panel's menu button MUST open the same menu.
- **FR-015**: The icon MUST have the tooltip "Agent Pulse".

**Settings › Menu bar**

- **FR-016**: The page MUST show a preview of the menu bar with the chosen icon animated in a working mood (2 running, 1 finished, limits at 42 % and 63 %), the chosen text and the current date and time. The preview MUST animate only while the page is open.
- **FR-017**: The page MUST offer the seven icons with still pictures, the seven dances (shown only when the crab is chosen) and the text choice with the hint "! needs input · ▶ running · ✓ finished".
- **FR-018**: Every choice MUST take effect in the menu bar at once and be saved (see 009).

### Key Entities

- **Tray mood**: the counts of running, waiting (not snoozed) and finished sessions, and the percentages of the first two limit gauges. Everything the icon shows comes from it.
- **Menu-bar settings**: icon (default crab), crab dance (default walk), text (default counts). Stored with the other settings (see 009).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A change in session status shows in the menu-bar icon and text within 2 seconds (session poll every 1.5 s, see 001, plus at most one frame of 125 ms).
- **SC-002**: The icon is legible in light and dark menu bars, with no white-on-light or black-on-dark artefacts.
- **SC-003**: At rest (nothing running or waiting) the menu-bar icon updates at most twice a second, and a static icon (signal bars, text, a still ring or spark) is redrawn only when its data changes.
- **SC-004**: Every distinct animation frame is drawn once and reused, so a long-running dance draws no new frames after its first 240-step loop.
- **SC-005**: Limits, sessions that need attention and Settings are all reachable in one click from the menu bar.

## Assumptions

- The icon is drawn by the panel's renderer (it has the canvas), which stays unthrottled while the panel is hidden (see 002's plan). The main process only turns the frames into menu-bar images and sets the text.
- Which limits exist and their reset texts come from 004 and 008; session status and snooze from 001.
- The full-size play triangle `▶` with a text-style selector is used as the running mark, because `▸` is too small in the menu-bar font.
- Fragile sources (constitution IV): this feature reads no undocumented Claude or Codex format. It relies on macOS tinting template images to match the menu bar, and on the menu-bar font having monospaced digits.
