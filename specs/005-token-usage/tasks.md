---

description: "Delivered tasks for Claude token usage"
---

# Tasks: Claude Token Usage

**Input**: Design documents from `/specs/005-token-usage/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Included; constitution V requires tests for parsing and counting logic.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define `TokenCounts`, `UsageTotals`, `DailyTokens`, `emptyTokens`, `addTokens` and `totalTokens` in src/core/types.ts
- [x] T002 [P] Add `TokenMetric` and `tokenMetric` (default `noCacheRead`) in src/shared/types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Implement `listTranscriptFiles` (main and subagent files) and `parseUsageLine` in src/core/transcripts.ts
- [x] T004 Implement `TokenLedger` with per-file cursors, 8 MiB chunks, partial-line carry-over and one-at-a-time scans in src/core/transcripts.ts
- [x] T005 Run `pollTokens` every 10 s in src/main/worker.ts through `Collector.pollTokens` in src/core/collector.ts

**Checkpoint**: Transcripts are counted incrementally in the collector.

---

## Phase 3: User Story 1 - Tokens per session (Priority: P1) 🎯 MVP

**Goal**: Each row shows its session's tokens, subagents included.

**Independent Test**: A session with a subagent shows one growing figure.

- [x] T006 [US1] Tally tokens per session, bill subagents to the parent and de-duplicate by message and request id in src/core/transcripts.ts
- [x] T007 [P] [US1] Test de-duplication, subagent billing, the model choice and split lines in test/transcripts.test.ts
- [x] T008 [US1] Attach `tokens` and `model` to each session in src/core/collector.ts
- [x] T009 [US1] Show tokens in rows, cache reads in the tooltip and the drawer detail in src/renderer/src/parts.tsx with `formatTokens` in src/renderer/src/format.ts

---

## Phase 4: User Story 2 - Today and this week (Priority: P1)

**Goal**: Today and this-week totals in the panel footer.

**Independent Test**: The footer grows by a turn's tokens within about 10 seconds.

- [x] T010 [US2] Keep hourly buckets for 8 days and implement `totalSince` in src/core/transcripts.ts
- [x] T011 [US2] Compute today from local midnight and the week from the weekly reset in `Collector.snapshot` in src/core/collector.ts
- [x] T012 [US2] Render the `Totals` footer in src/renderer/src/parts.tsx inside src/renderer/src/VerticalPanel.tsx

---

## Phase 5: User Story 3 - Choose whether cache reads count (Priority: P2)

**Goal**: One switch that applies to every Claude token figure.

**Independent Test**: Switching to "Also cache reads" raises every figure.

- [x] T013 [US3] Implement `tokenValue` in src/renderer/src/format.ts and use it in rows, totals and the Usage page
- [x] T014 [US3] Add the "Count tokens" control and the chart footer text in src/renderer/src/settings/UsagePage.tsx

---

## Phase 6: User Story 4 - Tokens per day over the last month (Priority: P2)

**Goal**: 31-day history from a cache file, charted per provider.

**Independent Test**: The Usage page's 7- and 30-day views match the transcripts; today matches the footer.

- [x] T015 [US4] Implement `UsageHistory` with the `history.json` cache, 31-day window, last-8-keys de-duplication and pruning in src/core/history.ts with `localDay` in src/core/days.ts
- [x] T016 [P] [US4] Test per-day sums, restarts from the cache with a completed line, and the window edge in test/history.test.ts
- [x] T017 [US4] Update history 30 s after start, then hourly, and on `refreshHistory` in src/main/worker.ts
- [x] T018 [US4] Ask for fresh history when Settings opens with totals older than 15 minutes and forward it to the settings window in src/main/index.ts
- [x] T019 [US4] Build the Today, 7-day and 30-day cards and one chart per provider, with the live figure for today, in src/renderer/src/settings/UsagePage.tsx

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T020 [P] Document token sources, the daily roll-up and the cache-read default in README.md
- [x] T021 [P] Print today and week totals and the scan time in scripts/snapshot.ts
- [x] T022 Run `yarn lint`, `yarn typecheck` and `yarn test`

---

## Dependencies & Execution Order

- Setup → Foundational → US1 and US2 (independent) → US3 → US4 → Polish.
- US4 reuses `parseUsageLine` and `listTranscriptFiles` from T003.

## Notes

- Codex daily totals and the provider switches are tracked in specs/008-codex; the "Waited on you" card in specs/001-session-tracking.
