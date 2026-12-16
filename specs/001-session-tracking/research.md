# Research: Session Tracking

Decisions recorded in code comments and commit messages.

## Status comes from Claude Code's per-process status files

- **Decision**: Read `~/.claude/sessions/<pid>.json` for the live status (`busy` / `waiting` / `idle`) and check
  each process is alive.
- **Rationale**: Every running Claude Code process keeps this file current, whatever app hosts it, so one small
  read covers terminal, desktop and VS Code. Files left behind by dead processes are filtered by a `kill 0` check;
  EPERM means the process exists under another user. "Claude rewrites these files constantly; a half-written one
  is picked up on the next poll."
- **Alternatives considered**: None recorded.

## "Finished" means "not seen yet"

- **Decision**: Mark a session finished on a busy → idle change and clear it when the user opens it from Agent
  Pulse, dismisses it, or focuses it in the desktop app after the turn ended (`lastFocusedAt`).
- **Rationale**: "Opening the session in the desktop app counts as reading it" (`status.ts`). The tracker's state
  is "persisted across app restarts" (`status.ts`), so finished marks survive a restart.
- **Alternatives considered**: None recorded.

## Desktop sessions open through `claude://code/continue`

- **Decision**: Open desktop sessions with `claude://code/continue?session=<local id>`.
- **Rationale**: "`continue` opens any session by id; `needs-input` only finds sessions waiting on a permission
  prompt and otherwise falls back to another session or a new one" (`openSession.ts`). The link is undocumented
  and was found by trying it out.
- **Alternatives considered**: `claude://code/needs-input`, rejected for the reason above.

## Terminal sessions: tab by tty, then the owning app, then resume

- **Decision**: Find the process's tty with `ps`, ask Terminal then iTerm2 (only if running) for the tab with that
  tty; else walk up to 12 parent processes to the first inside a `.app` bundle and activate it; else run
  `cd <cwd> && claude --resume <id>` in a new Terminal window.
- **Rationale**: "Opens a session where it lives: the desktop app, VS Code or its terminal" (`openSession.ts`).
  Folder and session id are single-quoted for sh "so `$(…)`, backticks and spaces in it stay literal", and escaped
  for AppleScript.
- **Alternatives considered**: None recorded.

## Pending question read from the transcript tail

- **Decision**: Read only the last 256 KB of a waiting session's transcript, cache the result per file size, and
  take the last tool call without a result, else the assistant's last line; clip to one line of 240 characters.
- **Rationale**: Transcripts can be very large; the question is always at the end. The cache makes polling a
  waiting session cost one `stat`.
- **Alternatives considered**: None recorded.

## Collector in a utility process, polled at two speeds

- **Decision**: Run collection in an Electron utility process; poll status files every 1.5 s, the desktop store and
  transcripts every 10 s; read the desktop store once before the first status poll.
- **Rationale**: "the first transcript scan takes seconds" (`worker.ts`), so it must stay off the main process;
  status files are small and cheap, the rest reads more. "Statuses first so the panel fills immediately; tokens
  and limits follow." The worker is restarted 2 s after a crash; state lives on disk.
- **Alternatives considered**: None recorded.

## Snapshots and state written only on change

- **Decision**: Post a snapshot to the main process and write `state.json` only when their content changed.
- **Rationale**: "generatedAt changes every time; compare the rest" (`worker.ts`): the snapshot is compared
  without its timestamp, and the state as written.
- **Alternatives considered**: None recorded.
