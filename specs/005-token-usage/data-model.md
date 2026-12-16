# Data Model: Claude Token Usage

## TokenCounts (`src/core/types.ts`)

| Field | Source field in the transcript |
|---|---|
| `input` | `message.usage.input_tokens` |
| `output` | `message.usage.output_tokens` |
| `cacheWrite` | `message.usage.cache_creation_input_tokens` |
| `cacheRead` | `message.usage.cache_read_input_tokens` |

Missing or non-numeric fields count as 0. The shown value is `input + output + cacheWrite`, plus `cacheRead` when the token metric is `all` (`tokenValue`, `src/renderer/src/format.ts`).

## Usage line (`parseUsageLine`, `src/core/transcripts.ts`)

Read only from lines that contain `"usage"`, parse as JSON and have `type: "assistant"` with `message.usage`.

| Field | Rule |
|---|---|
| `key` | `<message.id>:<requestId>`; null without a message id (then never de-duplicated) |
| `at` | `timestamp` parsed; the read time when missing or invalid |
| `model` | `message.model`, or null |
| `tokens` | TokenCounts |

## TranscriptFile

| Field | Rule |
|---|---|
| `path` | `~/.claude/projects/<project>/<session>.jsonl` or `…/<project>/<session>/subagents/<name>.jsonl` |
| `sessionId` | The file name without `.jsonl` for a main file; the parent folder name for a subagent file |
| `subagent` | True for files under `subagents/` |

## TokenLedger state (collector memory)

| Part | Contents | Lifetime |
|---|---|---|
| Cursor per file | byte offset, incomplete last line | Reset to 0 when the file shrinks |
| Session tally | TokenCounts, model, set of counted keys | For the app run |
| Hourly buckets | hour start (ms) → TokenCounts | Older than 8 days dropped after each scan |
| Main file per session | session id → path | Used for refreshes and pending-question reads |

Derived per snapshot (`Collector.snapshot`):

| Field | Rule |
|---|---|
| `Session.tokens` | the session's tally (zero counts when none) |
| `totals.today` | buckets from the hour of local midnight |
| `totals.week` | buckets from the hour of `week.resetsAt − 7 days` when that reset is in the future, else `now − 7 days` |

## History cache (`~/Library/Application Support/agent-pulse/history.json`)

```json
{
  "v": 1,
  "files": {
    "<transcript path>": {
      "offset": 123456,
      "days": { "2026-11-10": [input, output, cacheWrite, cacheRead] },
      "keys": ["<last 8 response keys>"]
    }
  }
}
```

| Rule | Detail |
|---|---|
| Version | Anything other than `v: 1` is ignored and rebuilt |
| Window | 31 local days ending today; lines before the window are skipped |
| Offset | Bytes up to the last complete line; an incomplete line is read again next time |
| Shrunk file | Entry restarted from offset 0 |
| Pruning | Files not written to since the window began, or gone, are removed; days before the window are removed |

`UsageHistory.daily()` sums all files per day and returns 31 entries `{ date, tokens }`, oldest first, ending today, with zero for days without use. The collector posts `{ claude: DailyTokens[], updatedAt }` to the main process, which forwards it to the settings window.

## Settings (`settings.json`)

| Field | Values | Default |
|---|---|---|
| `tokenMetric` | `noCacheRead` ("Input, output, cache writes"), `all` ("Also cache reads") | `noCacheRead` |
