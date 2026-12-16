# Research: Codex Tasks, Limits and Usage

Decisions recorded in the code comments of `src/core/codexSessions.ts`, `src/core/codexUsage.ts`,
`src/shared/usageDisplay.ts` and `src/renderer/src/settings/UsagePage.tsx`, and in the commit messages
that introduced Codex support (2026-11-10) and widened the task filter (2026-11-18).

## R1. Running tasks come from Codex Desktop's own databases

- **Decision**: Read the newest `state_<N>.sqlite` (threads) and `thread_history_<N>.sqlite` (turns) in
  the Codex data folder, read-only, with the history database attached in `mode=ro`, and list threads
  whose latest turn is `inProgress` with no `completed_at`.
- **Rationale**: Codex Desktop already writes its current turn and thread metadata into these two
  databases, so a small query answers "what is running" without talking to Codex. Opening them
  read-only means Agent Pulse never writes into Codex's folder (principle III). Any error (missing,
  busy or newer database) returns an empty list, so Claude session collection is never interrupted
  (principle IV).
- **Alternatives considered**: None recorded.

## R2. Judge a chat by its latest turn, and drop stale ones after 30 minutes

- **Decision**: Only the turn with the highest `rollout_ordinal` counts, and the thread's `updated_at`
  must be within the last 30 minutes.
- **Rationale**: A crash can leave an unfinished turn behind. Without these two rules a chat would show
  as running forever. The tests pin both: an older unfinished turn under a newer completed one is not
  listed, and a thread last updated 1,801 seconds ago is dropped.
- **Alternatives considered**: None recorded.

## R3. Agent-created and forked chats count; subagents and internal threads don't

- **Decision**: Accept `thread_source` values `user`, `agent_created_thread`, `agent_forked_thread` and
  no value; exclude any `source` containing `subagent`, threads attached to a parent, and other
  thread kinds.
- **Rationale**: Chats an agent creates or forks are real work the user follows, so they belong under
  Running. Subagents and internal threads (for example review or onboarding threads) are parts of
  another chat and would double-count it.
- **Alternatives considered**: The first version listed only `user` chats (and chats with no source);
  it was widened on 2026-11-18 because agent-created and forked chats were missing.

## R4. Codex limits and token totals through `codex app-server`

- **Decision**: Start the installed CLI as `codex app-server --listen stdio://`, send `initialize`, then
  `account/rateLimits/read` and `account/usage/read`, and stop it once both replied or after 12 s.
- **Rationale**: The app-server returns account data over stdio using the CLI's existing sign-in; no
  login or model turn is started and no credentials are read (principle III). The CLI runs in its own
  process group so that it and anything it starts are stopped together (SIGTERM, then SIGKILL after
  1 s).
- **Alternatives considered**: Reading Codex credentials and calling the service directly; ruled out by
  principle III (provider data that needs an account is fetched through the provider's own CLI).

## R5. Find the CLI where GUI apps can't see it

- **Decision**: Try the app's PATH, `~/.local/bin`, `/opt/homebrew/bin`, `/usr/local/bin`, the CLI
  bundled in the ChatGPT app, then `command -v codex` in a `zsh` login shell (5 s timeout).
- **Rationale**: An app started from the Dock or at login does not get the user's shell PATH, so
  version-manager shims are missed; the login shell finds them. The ChatGPT app ships a Codex CLI, so
  people without a separate install still get Codex limits.
- **Alternatives considered**: None recorded.

## R6. Show only the main Codex quota

- **Decision**: Use `rateLimitsByLimitId.codex`, or `rateLimits` when its `limitId` is missing or
  `codex`; ignore other buckets.
- **Rationale**: Model- or feature-specific buckets would crowd the display and are not the quota that
  stops Codex work.
- **Alternatives considered**: None recorded.

## R7. Two independent provider switches

- **Decision**: Store `usageProviders` as two booleans, Claude and Codex, both on by default; a provider
  that is off is hidden and not probed, and turning it on probes at once.
- **Rationale**: Any mix works, including neither, and a provider someone doesn't use costs nothing
  (principle II). The session list is not affected, so no running work is hidden.
- **Alternatives considered**: A single "Claude only / Codex only / Both" choice, used before; replaced,
  and an old stored value is carried over to the matching pair of switches.

## R8. One gauge per provider in the compact views

- **Decision**: With both providers shown, the pill, ticker and menu-bar text show one window per
  provider, preferring the 5-hour window and labelling a fallback with its real length (for example
  "7d").
- **Rationale**: The pill is small; four rings would not read at a glance (principle I). Labelling the
  fallback with its duration avoids passing a weekly figure off as a 5-hour one.
- **Alternatives considered**: None recorded.

## R9. Never add Codex and Claude tokens together

- **Decision**: Codex daily totals are shown and charted separately (owned by 005-token-usage).
- **Rationale**: The two count tokens differently: Codex's daily totals include cached input, cover the
  whole account across devices, use UTC dates and appear only once a day is over.
- **Alternatives considered**: None recorded.
