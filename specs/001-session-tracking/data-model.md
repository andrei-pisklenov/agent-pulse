# Data Model: Session Tracking

All types live in `src/core/types.ts`, `src/core/status.ts`, `src/core/collector.ts`, `src/core/liveSessions.ts`
and `src/core/desktopSessions.ts`.

## Inputs (read only)

### Live session (`LiveSession`, from `~/.claude/sessions/<pid>.json`)

| Field | Source field | Rule |
|---|---|---|
| pid | `pid` | Required number; the file is skipped unless the process is alive (`kill 0` succeeds or fails with EPERM). |
| sessionId | `sessionId` | Required string; the session key. |
| cwd | `cwd` | Required string. |
| startedAt | `startedAt` | Number; defaults to now. |
| source | `entrypoint` | `claude-desktop` → desktop, `claude-vscode` → vscode, anything else → cli. |
| name | `name` | Non-blank string or null. |
| status | `status` | `busy` or `waiting`; anything else → `idle`. |
| statusUpdatedAt | `statusUpdatedAt` | Number; defaults to startedAt. |
| waitingFor | `waitingFor` | String or null. |
| hostSessionId | `hostSessionId` | String or null (the desktop app's `local_…` id). |

A file whose `kind` is present and not `interactive` is skipped.

### Desktop session (`DesktopSession`, from `<store>/<account>/<org>/local_*.json`)

Only files modified within the last 24 hours are read. `sessionId` must start with `local_`. Fields:
`hostSessionId`, `cliSessionId`, `title`, `cwd`, `model`, `isArchived` (only `true` counts), `createdAt`,
`lastActivityAt`, `lastFocusedAt` (numbers or numeric strings, else 0).

## Shown

### Session (`Session` in `src/core/types.ts`)

`id`, `pid` (null for ended), `source` (`cli` | `desktop` | `vscode` | `codex`), `title`, `cwd`, `project`,
`status`, `waitingFor` and `pendingPrompt` (only while waiting), `snoozedUntil` (only while waiting and the snooze
is in the future), `background` (only on a session running background work, see 011), `statusSince`, `startedAt`,
`hostSessionId`, `model`, `tokens` (005).

### Attention stats (`AttentionStats`)

`blockedMs` (total waited today), `longestMs`, `waits` (count). Snapshot value = finished waits today plus each
session waiting now, measured from `max(statusSince, local midnight)`.

## Persisted: `~/Library/Application Support/agent-pulse/state.json`

Written by the collector process only when its content changed. A file without a `sessions` object (older
format) is ignored.

| Field | Type | Meaning |
|---|---|---|
| sessions | `Record<sessionId, TrackState>` | Tracked state of sessions seen in the last poll; sessions that are gone are removed. |
| day | `YYYY-MM-DD` (local) | Day the wait stats belong to; a different day on load or during a poll resets them. |
| waits | `AttentionStats` | Finished waits of that day. |
| snoozed | `Record<sessionId, ms epoch>` | Active snoozes; removed once the session is no longer shown as snoozed. |

### TrackState

| Field | Meaning |
|---|---|
| raw | Last raw status: `busy`, `waiting` or `idle`. |
| rawSince | When that raw status began (`statusUpdatedAt`). |
| finishedAt | When the last turn ended unseen; null when seen or not finished. |
| background | Idle but still waiting on background work (011). |
| backgroundEndedAt | When that background work ended, for the grace period (011). |

## Status transitions

```text
                raw busy                    raw waiting
   any  ───────────────────▶ running   any ─────────────▶ needs input
                                                          (wait recorded when it leaves this state)

   raw idle, background work open (011) ──────────▶ running ("in background")
   raw idle, background just ended (< 15 s, 011) ─▶ running
   raw idle, previous raw was busy ───────────────▶ finished (since = statusUpdatedAt)
   raw idle, background ended without new turn ──▶ finished (since = end of background work)
   finished ── opened from Agent Pulse / dismissed / focused in desktop app after finishedAt ──▶ idle
   raw idle, first seen or already seen ─────────▶ idle
   desktop record only, active < 24 h, not archived ─▶ ended
```

A wait ends when the raw status leaves `waiting` (its length is the next status's start minus the wait's start)
or when the session disappears (now minus the wait's start). Waits of zero or negative length are not counted.
