# Data Model: Claude Plan Limits

## LimitWindow (`src/core/types.ts`)

One bar of the `/usage` screen.

| Field | Type | Rules |
|---|---|---|
| `percent` | number | 0–100; values read above 100 are capped |
| `resetsAt` | ms epoch or null | Next occurrence after the read time, in the zone named in the text (else the Mac's zone); null when no time could be read |
| `resetsText` | string | The text after "Resets", up to and including the zone in parentheses, e.g. `Nov 1 at 8am (America/New_York)`; suffixes like `· 1h 53m of 5h` are not kept |

## Limits (`src/core/types.ts`)

What one probe produced. Held in memory by the collector and sent to every view inside the snapshot (`Snapshot.limits`); not persisted.

| Field | Type | Rules |
|---|---|---|
| `session` | LimitWindow or null | "Current session" bar (5-hour window) |
| `week` | LimitWindow or null | "Current week (all models)" bar |
| `weekModels` | `{ label, window }[]` | Other "Current week (…)" bars, label lower-cased; recorded, not displayed |
| `fetchedAt` | ms epoch | When the successful read happened; kept from the last good read after a failure |
| `error` | string or null | Last failure message; null after a good read |
| `signedOut` | boolean, optional | True only when `claude auth status` reported `loggedIn: false` |

State transitions in `Collector.setLimits`:

```text
good read ───────────────► replace everything (error = null)
failed read, had numbers ► keep numbers and fetchedAt, set error, signedOut = false
failed read, no numbers ─► store the empty result with its error
signed-out read ─────────► replace everything (no bars, signedOut = true)
```

## ProbeTrack (`src/core/probePlan.ts`)

One per provider (`claude`, `codex`) in the collector; in memory only, so a restart probes at once.

| Field | Type | Rules |
|---|---|---|
| `lastAt` | ms epoch or null | Null before the first probe: a probe is due at once |
| `active` | boolean | Set while polling sees a working session of that provider (Claude: busy and not only waiting on background tasks); cleared by each probe |
| `resetsAt` | (ms epoch or null)[] | Reset moments of the windows read last time; a moment between `lastAt` and now makes a probe due |
| `step` | index into `AUTO_STEPS_MS` | Starts at 4 (5 minutes) |

Automatic steps (`AUTO_STEPS_MS`): `[1, 2, 3, 4, 5, 10, 20]` minutes.

```text
next step = active ? max(0, min(step − 1, 3)) : min(step + 1, 6)
due when   now − lastAt + 5 s ≥ wait,  or a read reset moment has passed
wait       = automatic: AUTO_STEPS_MS[next step]
             fixed N:   active ? N : max(20 min, N)
after probe: lastAt = now, active = false, resetsAt = new resets,
             step = next step (the first probe keeps step 4)
```

## Forecast (`src/core/forecast.ts`)

Computed on demand, never stored. Window lengths: 5 hours (session) and 7 days (week); Codex windows use their own length.

| Field | Meaning |
|---|---|
| `exhaustsAt` | now + (100 − percent) / pace, only when the projection exceeds 100 % |
| `projectedPercent` | percent + pace × time left, rounded |
| `safePerHour` | (100 − percent) / hours left, at least 0 |

No forecast when `resetsAt` is null or past, or elapsed time is under 1 % of the window.

## Settings (`src/shared/types.ts`, stored in `settings.json`)

| Field | Default | Rules |
|---|---|---|
| `limitsCheckMinutes` | 0 (automatic) | ≥ 0; legacy `limitsRefreshMinutes` 5 → 0, other positive values kept; invalid → 0 |
| `features.paceForecast` | true | Shows or hides all forecast text |

## Files on disk

| Path | Contents |
|---|---|
| `~/Library/Application Support/agent-pulse/probe/` | Empty folder the probe runs in, trusted once by the probe |
| `~/Library/Application Support/agent-pulse/sign-in/Sign in to Claude Code.command` | Script that runs `claude auth login` |
| `~/Library/Application Support/agent-pulse/sign-in/signed-in` | Marker left by a successful sign-in, removed before each new sign-in |
