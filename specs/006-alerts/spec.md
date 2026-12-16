# Feature Specification: Alerts

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Notify me and ping when a session needs my input, play a sound when one finishes, let me hold alerts back for questions I answer right away, keep quiet at night, and warn me once when a plan limit gets high or is about to run out."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know when a session needs me (Priority: P1)

While working in another app, the person wants a notification and a ping when a Claude Code session stops to ask a question or for a permission, so it doesn't sit waiting.

**Why this priority**: A session waiting unnoticed is the main waste the app exists to prevent; the panel alone is easy to miss.

**Independent Test**: Start a session that asks a question; within about 2 seconds a notification titled with the session's name appears with the question as its text, and the Ping sound plays; clicking the notification opens the session.

**Acceptance Scenarios**:

1. **Given** "Notify when a session needs input" and "Play a sound" are on (defaults), **When** a session starts waiting, **Then** a notification shows the session's title, its project as the subtitle and the pending question as the body, and the Ping sound plays once.
2. **Given** the pending question is unknown or "Show what waiting sessions ask" is off, **When** the notification is shown, **Then** its body is "Needs input: <what it waits for>" or "Needs input".
3. **Given** the notification, **When** the person clicks it, **Then** the session opens (see 001-session-tracking) and its finished mark is cleared.
4. **Given** notifications are off but sound is on, **When** a session starts waiting, **Then** only the Ping plays.
5. **Given** several sessions come due at once, **When** the alert fires, **Then** one Ping plays and each session gets its own notification.
6. **Given** sessions were already waiting when the app started, **When** the first snapshot arrives, **Then** no alert is raised for them.
7. **Given** a waiting session is snoozed (see 001-session-tracking) before its wait was alerted, **When** it keeps waiting, **Then** no alert is raised until the snooze ends, and then it is alerted if the hold-back delay has passed; a wait already alerted before the snooze is not alerted again.

---

### User Story 2 - Hear when a session finishes (Priority: P2)

The person wants a soft sound when a session they left running finishes its turn, without a notification.

**Why this priority**: Useful but less urgent than a waiting session.

**Independent Test**: Start a turn, switch away, and hear the Glass sound when the session moves from running to finished.

**Acceptance Scenarios**:

1. **Given** sound is on, **When** a running session becomes finished, **Then** the Glass sound plays.
2. **Given** a session starts waiting in the same update, **When** another finishes, **Then** only the Ping (now or after the hold-back delay) plays, not the Glass too.
3. **Given** sound is off, **When** a session finishes, **Then** nothing plays.

---

### User Story 3 - Don't interrupt me for quick answers or at night (Priority: P2)

The person answers many questions within seconds and doesn't want those to interrupt; at night they want no sounds or notifications at all.

**Why this priority**: Without it alerts become noise and get switched off entirely.

**Independent Test**: Set "Alert once it has waited" to "After 1 minute"; answer a question within 30 seconds and get no alert; leave one for a minute and get it. Turn quiet hours on around the current time and get no sound or notification.

**Acceptance Scenarios**:

1. **Given** "Alert once it has waited" is "After 1 minute", "After 5 minutes" or "After 15 minutes", **When** a session has waited that long and is still waiting and not snoozed, **Then** the Ping and notification come at that moment.
2. **Given** the delay is set and the person answers before it ends, **When** the session stops waiting, **Then** no alert is raised for that wait.
3. **Given** the same session waits again later, **When** that new wait lasts long enough, **Then** it gets its own alert.
4. **Given** quiet hours are on (default range 22:00–08:00, running past midnight), **When** a wait comes due inside them, **Then** no sound and no notification are given, and that wait is not alerted later either.
5. **Given** quiet hours, **When** a session finishes, **Then** no Glass sound plays.
6. **Given** quiet hours, **When** the panel and menu bar update, **Then** they keep showing every state as usual.

---

### User Story 4 - Warn me before a limit stops me (Priority: P2)

The person wants one notification when a plan limit passes a chosen level, or when the pace forecast says it will run out before it resets, so they can slow down or plan around it.

**Why this priority**: The limit bars are visible only when looked at; a warning arrives when it matters. Depends on 004-plan-limits (and 008-codex for Codex limits).

**Independent Test**: With "Warn when a limit passes" at 80 % and the 5-hour limit at 82 %, one notification "Claude 5-hour limit at 82%" appears; it does not repeat until that limit resets, even after a restart; clicking it opens Settings › Usage.

**Acceptance Scenarios**:

1. **Given** the threshold is 80, 90 (default) or 95 %, **When** a limit's use reaches it, **Then** a notification "<limit name> at N%" says when it resets ("It resets in 2h 22m.", "It resets Sat 08:00." or "It resets soon.").
2. **Given** "Warn if it will run out before the reset" is on (default) and a limit is at least 30 % used, under 100 % and under the threshold, **When** the pace forecast says it runs out before the reset, **Then** a notification "<limit name> may run out" says "At this pace it runs out HH:MM, before it resets in …. It is at N% now."
3. **Given** a warning was shown for a limit window, **When** later checks read the same window, **Then** it is not shown again, also after the app restarts.
4. **Given** the limit resets, **When** the new window passes the threshold, **Then** it warns again.
5. **Given** the person changes the threshold, **When** a limit is already above the new threshold, **Then** it warns at once for the new threshold.
6. **Given** the threshold is "Never", **When** limits rise, **Then** only run-out warnings (if on) are given.
7. **Given** a usage provider is off (see 008-codex), **When** its limits would warn, **Then** nothing is shown for it.
8. **Given** quiet hours, **When** a limit warning applies, **Then** it is held back and shown at the first snapshot change after quiet hours end (at the latest the next successful limits check), if it still applies.

### Edge Cases

- Notifications are not supported or not allowed by macOS: nothing is shown; sounds still play (testing the permission: see 009-settings-and-setup).
- A threshold and a run-out forecast apply to the same window: only the threshold warning is given.
- A limit already at 100 %: no run-out warning (the threshold warning covers it unless the threshold is "Never").
- A limit with an unknown reset time: no run-out warning; the threshold warning says "It resets soon." or names the reset as read.
- A limit read after a failed check keeps its last good numbers (see 004-plan-limits) and can still warn; a signed-out Claude Code has no limits to warn about.
- Quiet hours with the same start and end time, or a time that can't be read, are never quiet.
- The hold-back delay is changed while sessions wait: their due time is worked out again at once.
- More than 60 warnings shown over time: only the newest 60 are remembered.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST treat each stretch of a session waiting as one wait, identified by the session and the moment it started waiting; a session waiting again later is a new wait.
- **FR-002**: System MUST alert about a wait once it has lasted the hold-back delay (`notifyAfterMinutes`: 0 = right away (default), 1, 5 or 15 minutes), while the session still waits and is not snoozed, and MUST alert about each wait at most once.
- **FR-003**: An alert MUST play the system Ping sound once per round of due waits when sound is on, and show one notification per due session when "Notify when a session needs input" is on.
- **FR-004**: A wait notification MUST show the session title, the project as subtitle, and the pending question (when known and "Show what waiting sessions ask" is on) or "Needs input: <reason>" / "Needs input" as body; it MUST be silent itself and open the session when clicked.
- **FR-005**: Waits already open when the app starts MUST NOT be alerted.
- **FR-006**: System MUST play the system Glass sound when a session goes from running to finished, unless sound is off, quiet hours are on, or a new wait started in the same update.
- **FR-007**: Quiet hours (`enabled` default off, `from` default 22:00, `to` default 08:00, local time; a range may run past midnight) MUST silence both sounds and wait notifications; waits that come due inside them MUST be dropped, not delivered afterwards.
- **FR-008**: Quiet hours MUST hold back limit warnings without marking them shown, so a warning that still applies is shown at the first snapshot change after quiet hours end (at the latest the next successful limits check).
- **FR-009**: System MUST check limit warnings for the Claude 5-hour and weekly limits and each Codex limit window ("Codex weekly limit" for a 7-day window, else "Codex <length> limit"), only for usage providers that are on.
- **FR-010**: A threshold warning MUST be given when a limit's use reaches `limitWarnPercent` (80, 90 (default), 95, or 0 = never), once per threshold and limit window.
- **FR-011**: A run-out warning MUST be given when `warnRunOut` is on (default), use is at least 30 % and below 100 %, the threshold warning does not apply, and the pace forecast (see 004-plan-limits) gives a run-out time before the reset; once per limit window.
- **FR-012**: A limit window MUST be identified by the limit's name and its reset time (or reset text when the time is unknown); shown warnings MUST be stored in `settings.json`, keeping the newest 60.
- **FR-013**: Limit warnings MUST be silent notifications that open Settings › Usage when clicked; they MUST be re-checked on every update and when the threshold or the run-out switch changes.
- **FR-014**: Settings › General MUST offer "Notify when a session needs input", "Alert once it has waited" (Right away, After 1, 5, 15 minutes), "Play a sound when a session finishes or waits" and "Quiet hours" with start and end times (disabled while quiet hours are off).
- **FR-015**: Settings › Usage MUST offer "Warn when a limit passes" (80 %, 90 %, 95 %, Never) and "Warn if it will run out before the reset", stating that it applies once a limit is 30 % used.

### Key Entities

- **Wait**: a session, the moment it started waiting; alerted or not.
- **Quiet hours**: on/off, start and end as local "HH:MM".
- **Limit warning**: a key (kind, threshold for threshold warnings, limit name, reset), a title and a body.
- **Shown warnings**: the keys of the newest 60 warnings shown, stored with the settings.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With no hold-back delay, the Ping and notification come within about 2 seconds of a session starting to wait (sessions are polled every 1.5 seconds).
- **SC-002**: With a hold-back delay, the alert comes within about 1 second after the delay ends, and never for a wait answered before then.
- **SC-003**: No sound or notification is produced during quiet hours.
- **SC-004**: Each limit warning is shown at most once per limit window and threshold, including across restarts.
- **SC-005**: A limit warning appears as soon as the check that reads the limit over the threshold completes (outside quiet hours).

## Assumptions

- Session statuses, the waiting reason, the pending question and snooze come from 001-session-tracking; the "finished" status means finished while nobody looked.
- Limits and the pace forecast come from 004-plan-limits (Claude) and 008-codex (Codex).
- Sounds are the macOS system sounds Ping and Glass; notifications use macOS Notification Center and need its permission.
- Fragile sources: none read directly. This feature relies only on the derived session statuses and limits, whose fragile upstream formats are named in 001-session-tracking, 004-plan-limits and 008-codex.
