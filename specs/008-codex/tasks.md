---

description: "Delivered tasks for Codex tasks, limits and usage"
---

# Tasks: Codex Tasks, Limits and Usage

**Input**: Design documents from `/specs/008-codex/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Vitest tests exist for task selection and provider/gauge selection; they are listed with the story they cover.

**Organization**: Tasks are grouped by user story. All tasks are delivered.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Types the rest builds on

- [x] T001 Add the `'codex'` session source, `CodexLimitWindow`, `CodexUsage` and the optional `Snapshot.codex` in src/core/types.ts
- [x] T002 [P] Add `UsageProviders` and the default `usageProviders: { claude: true, codex: true }` in src/shared/types.ts

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Visibility rules shared by the main process and the renderer

- [x] T003 Implement `displayedCodex`, `usageGauges` and `formatLimitWindow` in src/shared/usageDisplay.ts
- [x] T004 [P] Test provider selection, one gauge per provider, the fallback period and the Codex-only placeholder in test/usageDisplay.test.ts

**Checkpoint**: Views can ask what to show for any mix of providers

---

## Phase 3: User Story 1 - See running Codex Desktop chats (Priority: P1) 🎯 MVP

**Goal**: Running Codex Desktop chats are listed under Running and open in Codex

**Independent Test**: Start a Codex Desktop turn; the row appears within 2 s and opens the chat on click

- [x] T005 [US1] Read the newest state and thread-history databases read-only and select chats whose latest turn is in progress, updated in the last 30 minutes, in src/core/codexSessions.ts
- [x] T006 [P] [US1] Test user, agent-created, agent-forked and unsourced chats, and the exclusion of subagent, internal, archived, stale and older-turn cases, in test/codexSessions.test.ts
- [x] T007 [US1] Poll Codex tasks with every session poll and merge them into the sorted session list in src/main/worker.ts
- [x] T008 [P] [US1] Open Codex rows with `codex://threads/<id>` in src/main/openSession.ts
- [x] T009 [P] [US1] Show the "Codex" source tag and label in src/renderer/src/parts.tsx and src/renderer/src/format.ts
- [x] T010 [P] [US1] Print Codex tasks with the live snapshot in scripts/snapshot.ts

**Checkpoint**: Codex work is visible and one click away

---

## Phase 4: User Story 2 - See Codex plan limits and token totals next to Claude's (Priority: P2)

**Goal**: Codex limits and account token totals appear beside Claude's, one gauge per provider at rest

**Independent Test**: With a signed-in Codex CLI, the pill shows a Claude and a Codex gauge and the panel shows both limit cards and a "Codex account" line

- [x] T011 [US2] Find the Codex CLI (PATH, common folders, ChatGPT app bundle, login shell) and read limits and daily tokens from `codex app-server` with a 12 s timeout and process-group cleanup in src/core/codexUsage.ts
- [x] T012 [US2] Check Codex limits on its own probe track, marked active by running Codex tasks, in src/main/worker.ts
- [x] T013 [P] [US2] Show provider-labelled gauges in src/renderer/src/Pill.tsx and src/renderer/src/icons.tsx
- [x] T014 [P] [US2] Show the Claude and Codex limit cards in src/renderer/src/VerticalPanel.tsx and src/renderer/src/styles.css
- [x] T015 [P] [US2] Show Codex limits in the strip and ticker in src/renderer/src/Strip.tsx
- [x] T016 [P] [US2] Add `CodexLimitBars` and the "Codex account" today/7-day totals in src/renderer/src/parts.tsx
- [x] T017 [US2] List Codex limit windows and the Codex error in the tray menu, and one percentage per provider in the tray text, in src/main/index.ts
- [x] T018 [P] [US2] Include Codex windows in limit warnings in src/main/alerts.ts

**Checkpoint**: Both providers' limits are visible at a glance

---

## Phase 5: User Story 3 - Choose which providers' usage to show (Priority: P3)

**Goal**: Claude and Codex usage can be switched on or off in any mix; off means hidden and never checked

**Independent Test**: Switch Codex off: Codex figures vanish and no `codex app-server` starts; switch it on: limits appear at once

- [x] T019 [US3] Add the Claude and Codex switches and the Codex limit card in src/renderer/src/settings/UsagePage.tsx
- [x] T020 [US3] Skip checks for a provider that is off and check immediately when one is switched on in src/main/worker.ts
- [x] T021 [P] [US3] Apply `displayedCodex` before rendering in src/renderer/src/App.tsx
- [x] T022 [P] [US3] Carry over the older single provider choice in src/main/settings.ts

**Checkpoint**: All three stories work independently

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T023 [P] Describe Codex tasks, limits, provider switches and privacy in README.md

---

## Dependencies & Execution Order

- Setup (T001–T002) → Foundational (T003–T004) → user stories.
- US1 needs only the Setup types; US2 and US3 need the Foundational helpers. US3's worker change (T020) builds on US2's probe track (T012).

## Notes

- Open gap (principle V): `parseWindows` and `parseDailyTokens` in src/core/codexUsage.ts have no test. The next change there starts with a test built on a sample app-server reply.
