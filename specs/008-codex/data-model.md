# Data Model: Codex Tasks, Limits and Usage

Agent Pulse stores nothing Codex-specific of its own except the provider switches. Codex tasks and
Codex usage are rebuilt in memory by the collector worker and sent to the main process and renderer in
each snapshot.

## Codex task (a `Session` with `source: 'codex'`)

Built by `src/core/codexSessions.ts` from one `threads` row joined with its latest `thread_turns` row.

| Field | Value |
|---|---|
| `id` | `codex:` + thread id |
| `pid` | `null` |
| `source` | `'codex'` |
| `title` | thread `name`, else `title` (whitespace collapsed, at most 120 characters), else the project name, else `"Codex task"` |
| `cwd` | thread `cwd` |
| `project` | last folder of `cwd` (a `.claude/worktrees/…` path counts as its main folder) |
| `status` | always `'busy'` (shown under Running) |
| `waitingFor`, `pendingPrompt`, `snoozedUntil`, `hostSessionId`, `tokens` | `null` |
| `statusSince`, `startedAt` | turn `started_at`, else thread `updated_at`, in ms |
| `model` | thread `model` when it is a string, else `null` |

**Validation**: rows without a string `id`, a string `cwd` or a numeric start time are skipped.

**State transitions**:

```text
(not listed) ──latest turn inProgress, not completed, thread updated in the last 30 min──▶ running
running ──latest turn completed / newer turn added and completed──▶ (not listed)
running ──no thread activity for more than 30 min──▶ (not listed)
running ──chat archived──▶ (not listed)
```

There is no needs-input, finished or idle state for a Codex task.

## Codex limit window (`CodexLimitWindow`)

| Field | Value |
|---|---|
| `durationMinutes` | positive whole number from `windowDurationMins` (300 = 5 hours, 10,080 = a week) |
| `percent` | `usedPercent`, rounded and clamped to 0–100 |
| `resetsAt` | `resetsAt` seconds × 1000, or `null` when missing, not positive or implausibly large |
| `resetsText` | always empty (Codex gives a timestamp, not text) |

At most one window per length; windows are sorted shortest first. Only the main Codex quota is read.

## Codex usage (`CodexUsage`, `Snapshot.codex`)

| Field | Value |
|---|---|
| `windows` | the limit windows above (0–2) |
| `dailyTokens` | up to 31 `{ date: 'YYYY-MM-DD' (UTC), tokens }`, newest first, one per date; `null` when the usage request failed or never answered |
| `limitError` | `"Codex limits unavailable"` until at least one window was read, then `null` |

`Snapshot.codex` is absent when no Codex CLI was found or before the first check. Each check replaces
the previous value entirely. Kept in memory only.

`displayedCodex(providers, usage)` decides what the views see: nothing when Codex is off; the usage when
present; when Codex is the only provider on and there is no usage yet, a placeholder with no windows and
`limitError: "Codex limits unavailable"`.

## Usage providers (`Settings.usageProviders`)

Stored in `~/Library/Application Support/agent-pulse/settings.json` with the other settings (see
009-settings-and-setup).

| Field | Default | Meaning |
|---|---|---|
| `claude` | `true` | show Claude limits and token figures; run the `/usage` probe |
| `codex` | `true` | show Codex limits and token totals; run the Codex app-server check |

**Reading older files**: a stored string `"claude"` becomes `{ claude: true, codex: false }`, `"codex"`
becomes `{ claude: false, codex: true }`; any other value (including `"both"`) or a missing or non-boolean
field falls back to the default for that field.

The worker gets the switches at start (environment variable `PULSE_USAGE_PROVIDERS`) and on every
settings change (`configure` message). A switch going from off to on triggers an immediate check.

## Codex probe track

The worker keeps one schedule track per provider (last check, activity since, reset times, step); the
Codex track is marked active whenever a Codex task is running. The track and its rules belong to
004-plan-limits.
