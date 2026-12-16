# Data Model: Alerts

## Wait (main-process memory)

| Field | Rule |
|---|---|
| key | `<session id>:<statusSince>` (`waitKey`); a new waiting stretch has a new `statusSince` and so a new key |
| needs you | status `waiting` and not snoozed (`needsYou`) |
| due at | `statusSince + notifyAfterMinutes × 60 s` |

State per wait:

```text
open, not due ──(delay passes, still needs you)──► due
due ──(outside quiet hours)──► alerted (Ping if sound on, notification if notifyWaiting)
due ──(inside quiet hours)──► alerted silently (dropped)
open at app launch ──► alerted silently
any ──(session stops waiting)──► forgotten
```

The set of alerted keys keeps only waits whose session still has status `waiting` (snoozed ones included, so a wait alerted before a snooze is not alerted again when the snooze ends).

## Finish sound (main-process memory)

The previous snapshot's status per session id. Glass plays when some session is `finished` now and was `busy` before, and no session newly needs input in the same snapshot.

## QuietHours (`src/shared/types.ts`, in `settings.json`)

| Field | Default | Rules |
|---|---|---|
| `enabled` | false | Off: never quiet |
| `from` | `"22:00"` | Local `H:MM` or `HH:MM`; unreadable → never quiet |
| `to` | `"08:00"` | `from < to`: quiet from ≤ t < to; `from > to`: runs past midnight; equal: never quiet |

## LimitWarning (`src/main/alerts.ts`)

| Field | Rule |
|---|---|
| `key` | Threshold: `over:<threshold>:<name>:<resetsAt or resetsText>`; run-out: `runout:<name>:<resetsAt or resetsText>` |
| `title` | `<name> at N%` or `<name> may run out` |
| `body` | Threshold: `It resets in 2h 22m.` / `It resets Sat 08:00.` / `It resets soon.`; run-out: `At this pace it runs out HH:MM[, before it resets in …]. It is at N% now.` |

Limit names: `Claude 5-hour limit`, `Claude weekly limit`, `Codex weekly limit` (10,080-minute window), `Codex <length> limit` (others, e.g. `Codex 5h limit`). Window lengths for the forecast: 5 hours, 7 days, or the Codex window's own length.

Decision per window:

```text
threshold > 0 and percent ≥ threshold → threshold warning (if key not shown); skip run-out
else warnRunOut and 30 ≤ percent < 100 and forecast.exhaustsAt → run-out warning (if key not shown)
```

## Settings (`settings.json`)

| Field | Default | Values |
|---|---|---|
| `notifyWaiting` | true | Notify when a session needs input |
| `sound` | true | Ping on waits, Glass on finish |
| `notifyAfterMinutes` | 0 | 0, 1, 5, 15 in the UI |
| `quietHours` | `{ enabled: false, from: "22:00", to: "08:00" }` | see above |
| `limitWarnPercent` | 90 | 80, 90, 95, 0 (never) |
| `warnRunOut` | true | Run-out warnings on or off |
| `warned` (top level, next to `settings`) | `[]` | Keys of shown limit warnings, newest 60 kept; non-strings dropped on load |
