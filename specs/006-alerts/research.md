# Research: Alerts

Decisions visible in the code comments and commit history of alerts. The first version (2026-11-04) pinged and notified as soon as a session started waiting and played Glass when one finished; the hold-back delay, quiet hours, limit warnings and the `src/main/alerts.ts` module arrived on 2026-11-10 (commit "Settings: a settings window, a slim menu and a setup guide").

## 1. Hold an alert back until the wait has lasted a while

- **Decision**: Alert once a wait has lasted `notifyAfterMinutes` (right away, 1, 5 or 15 minutes); a wait is keyed by session and the moment it started waiting, so a later wait of the same session is a new one (`src/main/alerts.ts`).
- **Rationale**: Skips questions the person answers right away (Settings › General hint), so alerts stay worth reading.
- **Alternatives considered**: Alerting on every new wait at once, the first version; still the default ("Right away").

## 2. Drop waits that come due in quiet hours

- **Decision**: A wait that comes due during quiet hours is marked handled and never alerted (`src/main/index.ts`: "dropped, not saved for the morning").
- **Rationale**: The comment states the intent; the panel and the menu bar keep updating in quiet hours (Settings › General footer), so the wait stays visible.
- **Alternatives considered**: Saving due waits and alerting when quiet hours end, which the comment rules out.

## 3. Hold limit warnings back in quiet hours

- **Decision**: In quiet hours the limit check returns before marking anything shown, so a warning that still applies comes after quiet hours end (`src/main/index.ts`).
- **Rationale**: Not stated in the code; the settings footer only says "Quiet hours also hold back limit warnings". The behaviour differs from waits (decision 2) and is recorded in the spec as it works now.

## 4. One sound per event

- **Decision**: A session that starts waiting gets the Ping (now or after the delay), not the Glass too, even when another session finishes in the same update (`src/main/index.ts`). Notifications are created silent and the app plays the sound itself, through the same sound switch and quiet-hours check for both sounds.
- **Rationale**: The code comment: "A session that starts waiting gets the Ping (now or after the delay), not the Glass too." The waiting session is the one that needs the person.

## 5. Don't alert about waits that existed before launch

- **Decision**: Sessions already waiting when the app starts are marked as handled (`src/main/index.ts`).
- **Rationale**: They were seen before; restarting the app should not re-alert.

## 6. Run-out warnings need 30 % use

- **Decision**: The run-out warning waits until a limit is at least 30 % used (`RUN_OUT_MIN_PERCENT`, `src/main/alerts.ts`).
- **Rationale**: An early burst in a fresh window would otherwise forecast a run-out and alert for nothing.

## 7. Past the threshold, no run-out warning

- **Decision**: Once a limit passes the threshold, only the threshold warning is considered (`src/main/alerts.ts`).
- **Rationale**: Past the threshold the run-out forecast would only repeat the same news.

## 8. Remember shown warnings across restarts

- **Decision**: Warning keys include the limit's reset, are stored in `settings.json` (`warned`) and capped at the newest 60 (`MAX_WARNED`).
- **Rationale**: A restart must not repeat a warning; older keys belong to windows that reset long ago (`src/main/index.ts`, `src/main/settings.ts`).
