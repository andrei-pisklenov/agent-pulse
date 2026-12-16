# Feature Specification: Claude Token Usage

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "Show how many tokens each Claude Code session has used, my totals for today and this week, and a chart of tokens per day over the last month, all counted from the transcripts on my Mac."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tokens per session (Priority: P1)

A person running several Claude Code sessions wants to see which one is burning the most tokens, including what its subagents used, right in the session list.

**Why this priority**: It is the token figure people look at most, and it explains a limit bar that moves fast (see 004-plan-limits).

**Independent Test**: Run a session that starts a subagent; the session's row shows one token figure that grows as the session and its subagent work, within about 10 seconds.

**Acceptance Scenarios**:

1. **Given** a session with a transcript, **When** the panel shows its row, **Then** the right-hand column shows its tokens (e.g. "12.4k", "1.2M"), and the row's tooltip adds how many of them were cache reads.
2. **Given** the session started subagents, **When** its tokens are counted, **Then** the subagents' tokens are added to the session, and the session's model is taken from its own transcript only.
3. **Given** one API response is written to the transcript as several lines that repeat the same usage, **When** tokens are counted, **Then** that response counts once.
4. **Given** the strip's session drawer, **When** a session is shown, **Then** it lists total tokens, output tokens and cache reads.

---

### User Story 2 - Today and this week (Priority: P1)

The person wants to know how much they have used today and in the current weekly limit window, without opening anything.

**Why this priority**: Together with the limit bars it answers "how hard am I working the plan?" at a glance.

**Independent Test**: The panel's footer shows "Today N tok · This week M tok"; after a session's turn the numbers grow by that turn's tokens within about 10 seconds.

**Acceptance Scenarios**:

1. **Given** transcripts with use today, **When** the vertical panel is open, **Then** its footer shows "Today" and "This week" token totals ("Claude today" when Codex figures are shown as well).
2. **Given** the weekly limit's reset time is known and in the future, **When** "This week" is computed, **Then** it counts from 7 days before that reset; otherwise it counts the last 7 days.
3. **Given** "Today", **When** it is computed, **Then** it counts from local midnight.

---

### User Story 3 - Choose whether cache reads count (Priority: P2)

Cache reads re-read the same context on every turn and dwarf every other figure, so by default they are left out; someone who wants every token can include them.

**Why this priority**: The default suits most people; the option exists because people reasonably differ.

**Independent Test**: Switch "Count tokens" to "Also cache reads" in Settings › Usage; every token figure in the panel, rows and Usage page grows accordingly, and the chart footer explains the choice.

**Acceptance Scenarios**:

1. **Given** the default "Input, output, cache writes", **When** any Claude token figure is shown, **Then** it is input + output + cache-write tokens.
2. **Given** "Also cache reads", **When** any Claude token figure is shown, **Then** cache-read tokens are added.
3. **Given** either choice, **When** the Usage page chart is shown, **Then** its footer says which tokens the Claude figures include.

---

### User Story 4 - Tokens per day over the last month (Priority: P2)

On the Usage page the person sees totals for today, 7 days and 30 days, and a chart of tokens per day for each usage provider, without the app re-reading every transcript each time.

**Why this priority**: It shows trends and heavy days; it builds on the same counting as Stories 1–3.

**Independent Test**: Open Settings › Usage; switch the chart between 7 and 30 days; the totals and bars match the transcripts, and today's bar matches the panel's "Today" figure.

**Acceptance Scenarios**:

1. **Given** the Usage page, **When** it is shown, **Then** it has cards for Today, 7 days and 30 days with one line per usage provider that is on, never a combined figure.
2. **Given** the chart, **When** the person picks "7 days" (default) or "30 days", **Then** one chart per provider shows a bar per day, today labelled "Today", and in the 30-day view every fifth day labelled with its date.
3. **Given** daily totals have not been computed yet, **When** the page is shown, **Then** today's Claude figure is still shown (from the live count) and earlier days show "–".
4. **Given** Codex is on as well, **When** the page is shown, **Then** Codex gets its own chart and its own card lines, never added to Claude's (Codex figures: see 008-codex).
5. **Given** the settings window opens and the daily totals are more than 15 minutes old, **When** it shows, **Then** the totals are recomputed.

### Edge Cases

- A transcript's last line is still being written: it is kept aside and read once complete.
- A transcript gets shorter (rewritten): it is read again from the start.
- A transcript is deleted between listing and reading: it is skipped.
- A line that is not JSON, not an assistant turn or has no usage is ignored.
- A usage line without a readable timestamp counts at the time it is read.
- A model name in angle brackets (e.g. `<synthetic>`) does not become the session's model.
- Transcripts not written to in the last 8 days are not read for the live counts; files not written to since the start of the daily window are not read for the history and drop out of its cache.
- Days older than the daily window drop out of the stored history.
- Claude usage is switched off (see 008-codex): rows show "–", the footer totals and the Claude chart and cards are hidden; transcripts are still read, because session tracking needs them.
- A daily roll-up fails: it is tried again at the next hourly round.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST count tokens from the `message.usage` of assistant lines in `~/.claude/projects/<project>/<session>.jsonl` and in the session's subagent files `~/.claude/projects/<project>/<session>/subagents/*.jsonl`, as four counts: input, output, cache write, cache read.
- **FR-002**: System MUST bill subagent tokens to their parent session.
- **FR-003**: System MUST count each API response once, recognising repeats by message id plus request id.
- **FR-004**: System MUST read transcripts incrementally: only bytes added since the previous read, in chunks of at most 8 MiB, keeping an incomplete last line until it is complete.
- **FR-005**: System MUST rescan transcripts every 10 seconds (after the previous scan ends), and re-read a session's main transcript as soon as its turn ends.
- **FR-006**: System MUST keep hourly totals for the last 8 days and compute "today" from local midnight and "this week" from 7 days before the weekly limit's reset (or the last 7 days when that reset is unknown), both at hour granularity.
- **FR-007**: System MUST show each session's tokens in its row, its cache reads in the tooltip, and total, output and cache-read tokens in the strip's session drawer, formatted as plain numbers under 1,000, then "k", "M" and "B".
- **FR-008**: System MUST show "Today" and "This week" totals in the vertical panel's footer when Claude usage is on.
- **FR-009**: Users MUST be able to choose "Input, output, cache writes" (default) or "Also cache reads" under "Count tokens"; the choice MUST apply to every Claude token figure.
- **FR-010**: System MUST keep Claude daily totals for the last 31 local days in `~/Library/Application Support/agent-pulse/history.json`, storing per file the bytes read and its per-day counts, so each update reads only what was appended and skips unchanged files.
- **FR-011**: System MUST update the daily totals 30 seconds after the collector starts, then 60 minutes after each update ends, and on request when the settings window opens with totals older than 15 minutes or none at all; only one update runs at a time.
- **FR-012**: When counting daily totals, System MUST count a response repeated within the last 8 responses of the same file once.
- **FR-013**: The Usage page MUST show Today, 7-day and 30-day totals and a per-day chart for each usage provider that is on, MUST use the live count for today's Claude figure, and MUST NEVER add Claude and Codex figures together.
- **FR-014**: The chart MUST scale its axis to a round top (1, 2 or 5 times a power of ten), label the top, half and zero, show each day's figure on hover, and show "–" for days without a known figure.
- **FR-015**: When Claude usage is off, System MUST hide Claude token figures (rows show "–", footer totals, cards and chart hidden).

### Key Entities

- **Token counts**: input, output, cache-write and cache-read tokens.
- **Session tally**: a session's token counts (its own and its subagents'), its model, and the responses already counted.
- **Hourly bucket**: token counts for one clock hour, kept for 8 days.
- **Usage totals**: today and this week, sent with every snapshot.
- **Daily history**: per transcript file, bytes read, the last 8 response keys and per-local-day counts; summed into one entry per day, oldest first, ending today.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A session's token figure and the today/week totals reflect new transcript lines within about 10 seconds plus scan time, and immediately after a turn ends for that session's own transcript.
- **SC-002**: After the first scan, each further scan reads only appended bytes: a scan with no new transcript lines opens no file for reading.
- **SC-003**: Daily totals are refreshed about once an hour while the app runs and whenever the settings window opens with totals over 15 minutes old; today's figure on the Usage page is always the live count.
- **SC-004**: A response written as several lines counts once in every figure (verified by tests).
- **SC-005**: No Claude transcript content or token count leaves the Mac.

## Assumptions

- Token figures are local counts from transcripts on this Mac; use from other devices or claude.ai is not included (it shows in the plan limits, see 004-plan-limits).
- Today's figure on the Usage page comes from the live hourly totals; earlier days come from the daily history, so both use local days.
- The "Waited on you" card on the Usage page belongs to 001-session-tracking; Codex daily totals to 008-codex.
- Fragile sources (undocumented, may change with any Claude Code update):
  - The transcript folder layout under `~/.claude/projects`: one `<session>.jsonl` per session and `<session>/subagents/*.jsonl` for its subagents.
  - Transcript line fields: `type: "assistant"`, `timestamp`, `requestId`, `message.id`, `message.model`, and `message.usage` with `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`.
  - Claude Code writing one response as several lines (one per content block) that repeat the same usage, next to each other.
