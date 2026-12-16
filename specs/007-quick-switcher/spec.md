# Feature Specification: Quick Switcher and Shortcuts

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Give me a Spotlight-style switcher on a global shortcut (⌃⌥C) that lists my sessions, lets me type to filter, switch between all, waiting, running and unread, open one with Enter and snooze one with ⌘S, plus a second shortcut (⌃⌥P) for the panel. Let me change both shortcuts and tell me when another app already has them."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find and open a session from the keyboard (Priority: P1)

From any app, the user presses ⌃⌥C. A small window appears in the middle of the screen they are working on, with a
search field and the list of sessions. They type a few letters, press ↵, and the session opens where it lives.

**Why this priority**: The fastest way to reach a session without the mouse; the main reason for the shortcut.

**Independent Test**: With three sessions in different projects, press ⌃⌥C, type part of one project's name,
press ↵; that session opens and the switcher closes.

**Acceptance Scenarios**:

1. **Given** any app is in front, **When** the user presses the switcher shortcut, **Then** the switcher appears on
   the display under the pointer, centred horizontally and in the upper part of the screen, above other windows
   and on every Space, including full-screen apps, with the search field focused.
2. **Given** the switcher is open, **When** the user types words, **Then** only sessions whose title, project,
   pending question or source name contain every word (ignoring case) are listed.
3. **Given** a list, **When** the user presses ↓ or ↑ or moves the pointer over a row, **Then** that row is
   selected and scrolled into view; the first row is selected after each change of text or tab.
4. **Given** a selected row, **When** the user presses ↵ or clicks a row, **Then** the session opens as in
   001-session-tracking (finished sessions become idle) and the switcher closes.
5. **Given** the switcher is open, **When** the user presses Esc or clicks another window, **Then** the switcher
   closes.
6. **Given** the switcher was used before, **When** it opens again, **Then** the search text is empty and the first
   row is selected; the tab chosen last time is kept.
7. **Given** no session matches, **When** the list is shown, **Then** it says "No matching sessions".

---

### User Story 2 - Narrow to what matters (Priority: P2)

The user switches the list between **All**, **Needs input**, **Running** and **Unread** (finished, not seen yet)
with ⇥, and snoozes a waiting session with ⌘S without leaving the switcher.

**Why this priority**: Makes the switcher a triage tool, not just a launcher.

**Independent Test**: Press ⇥ once; only waiting sessions are listed. Select one and press ⌘S; it shows as
snoozed.

**Acceptance Scenarios**:

1. **Given** the switcher is open, **When** the user presses ⇥ (or ⇧⇥), **Then** the next (or previous) tab is
   chosen, wrapping around; clicking a tab chooses it too.
2. **Given** the tabs, **When** they are shown, **Then** each shows how many sessions it holds, counted over all
   sessions regardless of the search text.
3. **Given** a selected session that needs input, **When** the user presses ⌘S, **Then** it is snoozed for
   15 minutes, or woken if it was snoozed (snooze rules: 001-session-tracking).
4. **Given** a selected session that does not need input, **When** the user presses ⌘S, **Then** nothing happens.
5. **Given** a row, **When** it is shown, **Then** it has the status icon (the calmer running icon for background
   work, see 011-background-tasks), the title, and "project · source · age"; with "Show what waiting sessions ask"
   on, the pending question follows in quotes.

---

### User Story 3 - Bring up the panel from the keyboard (Priority: P2)

The user presses ⌃⌥P to bring up the full panel without hovering, and again to let it rest.

**Why this priority**: The panel at rest is small; the keyboard way to see everything.

**Independent Test**: With the panel resting as a pill, press ⌃⌥P: the full panel opens and stays open. Press it
again: it rests as a pill.

**Acceptance Scenarios**:

1. **Given** the panel is hidden, **When** the user presses the panel shortcut, **Then** the panel is shown, fully
   open.
2. **Given** the panel is shown, **When** the user presses the panel shortcut, **Then** it switches between fully
   open and its resting form (pill or strip, see 002-panel-and-pill); it is not hidden.
3. **Given** the quick switcher is switched off in Settings › General, **When** the user presses the switcher
   shortcut, **Then** it acts as the panel shortcut.

---

### User Story 4 - Change the shortcuts and see conflicts (Priority: P3)

In Settings › General the user clicks a shortcut and presses new keys. If another app already uses the keys, Agent
Pulse says so.

**Why this priority**: Needed only when the defaults clash with another app or the user's habits.

**Independent Test**: Click "Find a session", press ⌃⌥K; the new keys show and work at once. Set a shortcut that
another app holds; "Another app uses these keys" appears.

**Acceptance Scenarios**:

1. **Given** the user clicks a shortcut field, **When** it is recording, **Then** it says "Press the new keys…" and
   Agent Pulse's global shortcuts are paused, so pressing the current keys records them instead of firing them.
2. **Given** recording, **When** the user presses keys with ⌃, ⌥ or ⌘, **Then** they are saved and take effect at
   once.
3. **Given** recording, **When** the user presses keys without ⌃, ⌥ or ⌘ (⇧ alone is not enough), **Then** the
   field says "Add ⌃, ⌥ or ⌘ to the keys" and keeps recording.
4. **Given** recording, **When** the user presses Esc or clicks elsewhere, **Then** recording stops and the
   shortcut is unchanged.
5. **Given** a saved shortcut that cannot be registered because another app holds it (or it is not a valid
   shortcut), **When** the settings are shown, **Then** the field says "Another app uses these keys", the Setup
   page marks it "Taken", and it counts as something to finish in Setup (009-settings-and-setup).

### Edge Cases

- With a non-Latin keyboard layout or ⌥ held, keys are recorded by their position, so ⌥C is recorded as C, not ç.
- Only letters, digits, F-keys, Space, arrows, Return, Tab and the keys `` ` - = [ ] ; ' , . / \ `` can be recorded;
  other keys are ignored while recording.
- If both shortcuts are set to the same keys, only the switcher shortcut is registered and both show as working.
- An invalid shortcut written into settings.json by hand is not registered and shows as taken; the menu-bar menu
  still works.
- The pending question is searched even when "Show what waiting sessions ask" hides it from rows.
- The list updates live while the switcher is open; Codex sessions are listed too (008-codex).
- A panel brought up by the shortcut stays fully open until the shortcut is pressed again, even when the pointer
  leaves it.
- With "Rest as pill, expand on hover" switched off, the visible panel is always fully open, so the panel shortcut
  has no visible effect unless the panel was hidden.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST register two global shortcuts, by default ⌃⌥C (find a session) and ⌃⌥P (panel).
- **FR-002**: With the quick switcher on (default), the find shortcut MUST open the switcher; with it off, the find
  shortcut MUST act as the panel shortcut.
- **FR-003**: The switcher MUST open on the display under the pointer, 560 × 420 points, centred horizontally and
  18 % down the usable screen area, above other windows and on all Spaces including full-screen ones, and take
  keyboard focus.
- **FR-004**: The switcher MUST close when it loses focus, on Esc, and after opening a session.
- **FR-005**: The switcher MUST filter sessions by every whitespace-separated word of the search text, ignoring
  case, against title, project, pending question and source name.
- **FR-006**: The switcher MUST offer the tabs All, Needs input, Running and Unread with their counts over all
  sessions, cycled by ⇥ and ⇧⇥.
- **FR-007**: ↵ and click MUST open the selected session; ⌘S MUST toggle a 15-minute snooze on a selected session
  that needs input.
- **FR-008**: Each time the switcher is shown, the search text MUST be cleared and the first row selected.
- **FR-009**: The panel shortcut MUST show the panel fully open when it is hidden, and otherwise switch between
  fully open and resting.
- **FR-010**: Users MUST be able to change both shortcuts and switch the quick switcher off in Settings › General;
  a change MUST take effect immediately and be saved.
- **FR-011**: A recorded shortcut MUST include ⌃, ⌥ or ⌘; global shortcuts MUST be paused while recording.
- **FR-012**: System MUST report, per shortcut, whether it could be registered, and show a shortcut that could not
  as taken in Settings › General and the Setup page.
- **FR-013**: The switcher MUST follow the panel's theme (glass or terminal HUD).

### Key Entities

- **Shortcut settings** (stored in settings.json, see 009-settings-and-setup): `hotkey` (default
  `Control+Alt+C`), `panelHotkey` (default `Control+Alt+P`), `features.quickSwitcher` (default on).
- **Shortcut status**: per shortcut, whether registration worked.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From any app, opening a specific session takes the shortcut, a few letters and ↵, with no mouse.
- **SC-002**: The switcher shows the same sessions and statuses as the panel at the moment it opens.
- **SC-003**: A changed shortcut works on the next key press, without restarting the app.
- **SC-004**: A shortcut held by another app is reported as taken as soon as it is saved.

## Assumptions

- Session statuses, snoozes and opening come from 001-session-tracking; the panel's open and resting forms from
  002-panel-and-pill; the Setup page and the first-launch guide, which show the shortcuts, from
  009-settings-and-setup; the menu-bar menu, which shows the panel shortcut next to Show/Hide panel, from
  003-menu-bar-icon.
- A failed registration is taken to mean another app holds the keys; macOS does not say which app.
- **Fragile sources**: none. The switcher reads only Agent Pulse's own snapshot, and shortcuts use the operating
  system's global shortcut registration.
