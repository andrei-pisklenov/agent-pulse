# Research: Claude Token Usage

Decisions visible in the code comments and commit history of token counting.

## 1. Leave cache reads out by default

- **Decision**: Claude token figures are input + output + cache writes unless "Count tokens" is set to "Also cache reads" (setting `tokenMetric`, default `noCacheRead`, since 2026-11-04).
- **Rationale**: Cache reads re-read the same context on every turn, so they dwarf everything else and hide which session did real work (README "How it works"; Usage page footer).
- **Alternatives considered**: Counting every token, kept as the option.

## 2. Count each API response once

- **Decision**: Key each usage line by message id plus request id and count a key once (`src/core/transcripts.ts`).
- **Rationale**: Claude Code writes one API response as several lines, one per content block, each repeating the same usage.
- **Alternatives considered**: For the daily history, a full set of keys per file would grow without limit; since one response's lines are written next to each other, the last 8 keys per file are enough (`src/core/history.ts`).

## 3. Bill subagents to their parent session

- **Decision**: Files under `<session>/subagents/` add to that session's tally; their model is not taken as the session's model.
- **Rationale**: The session row should show what the whole piece of work cost.

## 4. Read only appended bytes

- **Decision**: Keep a byte offset and the incomplete last line per file; read new bytes in chunks of at most 8 MiB; start over if a file shrinks.
- **Rationale**: Transcripts grow to many megabytes and are rescanned every 10 seconds; constitution II requires incremental reads. The first scan takes seconds, which is why scanning runs in the collector utility process (`src/main/worker.ts`).

## 5. A small cache file for daily totals, updated hourly

- **Decision**: Daily totals for 31 days come from `history.json`, which keeps each file's offset and per-day counts; the collector updates it 30 seconds after start and then hourly (commit "Settings: a settings window, a slim menu and a setup guide", 2026-11-10).
- **Rationale**: With the cache an update reads only what was appended and files that did not change are not opened (`src/core/history.ts`); the first update after a fresh install reads the whole window once.

## 6. One chart per provider, never summed

- **Decision**: Each usage provider gets its own chart and its own line in the totals (commit "Usage: one chart per provider, and clearer setup hints", 2026-11-10).
- **Rationale**: Codex reports one total per day with cached input included, while Claude's count leaves cache reads out by default, so adding them up misled.
- **Alternatives considered**: One stacked Claude-plus-Codex chart with combined totals in the cards, the first version on 2026-11-10.

## 7. "This week" follows the weekly limit window

- **Decision**: The week total counts from 7 days before the weekly reset when it is known (`src/core/collector.ts`).
- **Rationale**: The figure then lines up with the weekly limit bar it sits next to.
