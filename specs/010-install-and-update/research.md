# Research: Install and Update from Source

Decisions recorded in the comments of `scripts/install-app.sh` and `scripts/update.sh`, in
`AGENTS.md`, and in the commits that added the Quick start (2026-11-04), `yarn update` and `AGENTS.md`
(2026-11-10), and the note on when `yarn update` can't run yet (2026-11-10).

## R1. Build from source; no prebuilt download

- **Decision**: People build the app from their own checkout; the result is not signed or notarized.
- **Rationale**: A copy built on the same Mac opens normally without signing (README, "It's
  unsigned"); only a copy moved to another Mac is stopped by Gatekeeper.
- **Alternatives considered**: None recorded.

## R2. Steps live in scripts, not in prose

- **Decision**: Installing is `yarn install-app` and updating is `yarn update`, each a short `sh`
  script called from `package.json`.
- **Rationale**: "The steps live in a script instead of prose, so they run the same way every time",
  whether a person or a coding agent runs them.
- **Alternatives considered**: The README's earlier update line, `git pull && yarn install && yarn
  install-app`; replaced by `yarn update`, which rebuilds only when something new came in and changes
  nothing when the checkout has local changes or isn't on `main`.

## R3. A coding agent can install and update it

- **Decision**: The README opens with a Quick start prompt for Claude Code (and a one-line `claude`
  command); `AGENTS.md` tells any agent to offer the install after a clone and what "update it" means;
  `CLAUDE.md` imports `AGENTS.md`.
- **Rationale**: Someone who clones the repo can ask Claude Code or Codex to install Agent Pulse, and
  later just say "update it". The prompt has the agent check the requirements and ask before installing
  anything system-wide.
- **Alternatives considered**: None recorded.

## R4. Refuse rather than repair a checkout

- **Decision**: `yarn update` stops without changing anything when the checkout isn't on `main` or has
  uncommitted changes to tracked files, and pulls only by fast-forward. Agents are told not to stash,
  reset or switch branches on their own.
- **Rationale**: The checkout may hold the person's own work; an update must never risk it. Untracked
  files cannot be overwritten by a fast-forward and do not block.
- **Alternatives considered**: None recorded.

## R5. Run the update from a function

- **Decision**: All of `update.sh` runs inside `main()`, called on the last line.
- **Rationale**: The shell has read the whole script before `git pull` can replace the file with a
  newer version, so a changed script cannot break the update in progress.
- **Alternatives considered**: None recorded.

## R6. Quit every running copy before replacing the app

- **Decision**: The install quits the installed app, any packaged copy, and this checkout's `yarn dev`
  Electron, waits 1 s, then replaces and opens the app.
- **Rationale**: So the new one takes over. Agent Pulse runs as a single instance, so an old copy left
  running would keep the new one from starting.
- **Alternatives considered**: None recorded.

## R7. Pick the build folder by architecture

- **Decision**: Use `release/mac-arm64/` on `arm64`, else `release/mac/`.
- **Rationale**: electron-builder names its output folder after the architecture; this lets Intel Macs
  install with the same command even though they are untested.
- **Alternatives considered**: None recorded.

## R8. Say what to do when `yarn update` can't run yet

- **Decision**: In a checkout that never ran `yarn install`, follow the install steps; in a checkout
  from before `yarn update` existed, run `git pull --ff-only` once, then `yarn update`.
- **Rationale**: Yarn runs scripts only after a first install, and older checkouts don't have the
  script until they pull once.
  As built, that `yarn update` finds no new commits in its own pull and does not reinstall (see the
  spec's Edge Cases); `yarn install && yarn install-app` is the step that actually installs the new
  build.
- **Alternatives considered**: None recorded.

## R9. Data outside the bundle, in a fixed folder

- **Decision**: The app sets its data folder to `~/Library/Application Support/agent-pulse` at start,
  before anything else.
- **Rationale**: Settings and usage history survive installs and updates, and the dev build, a packaged
  copy and the installed app share them.
- **Alternatives considered**: None recorded.
