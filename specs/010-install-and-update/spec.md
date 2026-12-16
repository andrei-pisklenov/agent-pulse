# Feature Specification: Install and Update from Source

**Feature Branch**: none (living spec on main)

**Created**: 2026-11-04

**Status**: Implemented

**Input**: User description: "There's no download, so let me build Agent Pulse from the repo and install it into Applications with one command, keep it up to date with another, or just ask my coding agent to do either. Don't lose my settings when it updates."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build and install the app with one command (Priority: P1)

After cloning the repository and running `yarn install` once, the person runs `yarn install-app`. It
builds `Agent Pulse.app`, quits any copy of Agent Pulse that is running (the installed app, a packaged
copy elsewhere, or this checkout's `yarn dev` build), replaces `/Applications/Agent Pulse.app` and
starts it. The crab appears in the menu bar. Nothing else on the Mac is changed.

**Why this priority**: There is no prebuilt download; without this nobody can run the app.

**Independent Test**: On a Mac that meets the requirements, clone, run `yarn install` and
`yarn install-app`, then check that `pgrep -fl "/Applications/Agent Pulse.app"` lists the app and the
menu-bar icon is shown. Run `yarn install-app` again and check that exactly one copy runs afterwards.

**Acceptance Scenarios**:

1. **Given** a fresh clone with dependencies installed, **When** the person runs `yarn install-app`, **Then** the app is built, copied to `/Applications/Agent Pulse.app` and started, and the script prints "Installed and started /Applications/Agent Pulse.app".
2. **Given** Agent Pulse is already running (installed, packaged elsewhere, or this checkout's dev build), **When** `yarn install-app` runs, **Then** the running copy is quit before the new one is copied in and started.
3. **Given** an Apple Silicon Mac, **When** the app is installed, **Then** the build is taken from the Apple Silicon output folder; **Given** any other architecture, **Then** it is taken from the generic macOS output folder.
4. **Given** the build step fails, **When** `yarn install-app` runs, **Then** nothing in `/Applications` is replaced.

---

### User Story 2 - Update to the latest version (Priority: P2)

The person runs `yarn update` in the checkout, or asks a coding agent there to "update Agent Pulse". It
pulls `main` from GitHub; if new commits came in, it reinstalls the app and lists them. If nothing is
new, it says the app is already up to date. It refuses to touch a checkout that is not on `main` or has
uncommitted changes to tracked files, and says why.

**Why this priority**: Fixes reach people only through an update; without a safe, repeatable update
they stay on old builds or break their checkout.

**Independent Test**: In a clean checkout on `main` that is behind GitHub, run `yarn update` and check
that it lists the new commits and the installed app is running again. Run it once more and check that
it says "already up to date" without rebuilding. Edit a tracked file, run it, and check that it stops
with the list of changed files and changes nothing.

**Acceptance Scenarios**:

1. **Given** a clean checkout on `main` with new commits on GitHub, **When** `yarn update` runs, **Then** it fast-forwards `main`, installs dependencies, rebuilds and reinstalls the app, and prints "Updated Agent Pulse. New since the last install:" followed by one line per new commit.
2. **Given** a clean checkout on `main` with nothing new and the app installed, **When** `yarn update` runs, **Then** it prints "Agent Pulse is already up to date (<short hash> <subject>)." and exits successfully without rebuilding.
3. **Given** a clean checkout with nothing new but no app in `/Applications`, **When** `yarn update` runs, **Then** it installs the app and prints "Installed Agent Pulse <short hash>.".
4. **Given** the checkout is on another branch, **When** `yarn update` runs, **Then** it prints "This checkout is on '<branch>', not main. Switch to main to update." and exits with code 2 without changing anything.
5. **Given** tracked files have uncommitted changes, **When** `yarn update` runs, **Then** it prints "This checkout has uncommitted changes. Commit or discard them, then update:" with the changed files and exits with code 2 without changing anything.
6. **Given** the reinstall finished, **When** Agent Pulse is not running from `/Applications` 2 seconds later, **Then** it prints how to start it (`open -a "Agent Pulse"`) and exits with code 1.
7. **Given** a person asks their coding agent to "update Agent Pulse" (or "update it" with nothing else in view), **When** the agent follows the repository's agent instructions, **Then** it runs `yarn update`, and if the update refuses it tells the person and asks what to do instead of stashing, resetting or switching branches.

---

### User Story 3 - Let a coding agent install it (Priority: P3)

The README's Quick start gives a prompt to paste into Claude Code (or to pass to `claude` in a
terminal). The agent clones the repository into `~/agent-pulse`, follows the README's Install section,
checks the requirements first, asks before installing anything system-wide, builds and installs the
app, and checks that it runs from `/Applications`. An agent opened in a fresh clone without the app
installed offers to do the same.

**Why this priority**: It lowers the barrier for people who don't build Electron apps, but the manual
path (User Story 1) already works without it.

**Independent Test**: In a Mac account without Agent Pulse, paste the Quick start prompt into Claude
Code and check that the agent asks before any system-wide install, finishes with the app running from
`/Applications`, and changes nothing outside the clone, the dependencies it was allowed to install and
`/Applications/Agent Pulse.app`.

**Acceptance Scenarios**:

1. **Given** the Quick start prompt, **When** the agent runs it, **Then** it checks for an Apple Silicon Mac, Node.js 22.12 or later with Yarn through Corepack, Git and a signed-in Claude Code before building.
2. **Given** a requirement is missing, **When** installing it would change the system, **Then** the agent asks the person first.
3. **Given** someone has just cloned the repository and `/Applications/Agent Pulse.app` does not exist, **When** they ask their agent to set it up, **Then** the agent offers to build and install it with `yarn install` and `yarn install-app`.

---

### User Story 4 - Keep data across installs, and uninstall cleanly (Priority: P4)

Settings, collector state and usage history stay in `~/Library/Application Support/agent-pulse`, apart
from the app, so installs and updates never reset them. To uninstall, the person switches off
**Launch at login**, quits Agent Pulse and deletes `/Applications/Agent Pulse.app`; deleting the data
folder too removes everything.

**Why this priority**: Losing settings or 30 days of history on every update would make updating
costly; uninstalling must be possible without a tool.

**Independent Test**: Change a setting, run `yarn update` (or `yarn install-app`), and check the setting
is unchanged. Follow the uninstall steps and check that no Agent Pulse process or login item remains.

**Acceptance Scenarios**:

1. **Given** custom settings and usage history, **When** the app is reinstalled or updated, **Then** they are unchanged.
2. **Given** the person runs `yarn dev` from the checkout, **When** the dev build starts, **Then** it uses the same data folder as the installed app.
3. **Given** the uninstall steps were followed, **When** the Mac restarts, **Then** Agent Pulse does not start.

---

### Edge Cases

- **No packaged app to install**: the install step stops with "No packaged app at <path>; run yarn package first." and exits with code 1.
- **`main` has diverged from GitHub**: the fast-forward-only pull fails, the update stops with Git's message, and nothing is rebuilt or installed.
- **No network**: the pull fails the same way; nothing changes.
- **Untracked files in the checkout**: they do not block an update; only changes to tracked files do.
- **A checkout that never ran `yarn install`**: Yarn does not run scripts yet, so the install steps (User Story 1) come first.
- **A checkout from before `yarn update` existed**: it has no such script; one `git pull --ff-only` brings it in. The following `yarn update` then sees no new commits in its own pull and, since the app is installed, says "already up to date" without rebuilding, so the installed app stays on the old build until `yarn install && yarn install-app` is run.
- **Commits pulled outside `yarn update`, or an update that stopped after its pull** (for example `yarn install` or the build failed): the next `yarn update` compares only the commit before and after its own pull, finds nothing new and does not reinstall; `yarn install && yarn install-app` brings the installed app up to date.
- **A `yarn dev` build from another checkout**: it is not quit by the install, which only quits this checkout's dev build and any packaged copy.
- **A second copy is started while one runs**: it quits at once and the running copy shows its panel, so only one copy ever runs.
- **The update script itself changes in the pull**: the running update finishes with the version it started with.
- **Launch at login left on when the app is deleted**: the README asks to switch it off first, so no stale login item remains.
- **The built app is copied to another Mac**: it is not signed or notarized, so Gatekeeper blocks it there until allowed in System Settings.

## Requirements *(mandatory)*

### Functional Requirements

**Requirements and build**

- **FR-001**: The project MUST build on macOS 13 or later with Node.js 22.12 or later and the Yarn version pinned in the project (4.17.1), provided through Corepack.
- **FR-002**: The build MUST produce an unpacked `Agent Pulse.app` (no installer image) in the Apple Silicon output folder on Apple Silicon and the generic macOS output folder elsewhere.
- **FR-003**: The packaged app MUST run as a menu-bar app with no Dock icon (the settings window adds one only while it is open; see 009-settings-and-setup).

**Install (`yarn install-app`)**

- **FR-004**: `yarn install-app` MUST build the app first and install only if the build succeeded.
- **FR-005**: Before installing, it MUST quit every running copy of the packaged app, wherever it lives, and this checkout's `yarn dev` build, then wait 1 second.
- **FR-006**: It MUST replace `/Applications/Agent Pulse.app` with the new build, start it, and print where it was installed.
- **FR-007**: Apart from the build (which writes the checkout's `out/` and `release/` folders and the build tools' own caches), it MUST NOT change anything outside `/Applications/Agent Pulse.app`; in particular it MUST NOT touch the data folder.

**Update (`yarn update`)**

- **FR-008**: `yarn update` MUST refuse, with exit code 2 and a message saying why, when the checkout is not on `main` or has uncommitted changes to tracked files; in that case it MUST change nothing.
- **FR-009**: It MUST update `main` only by fast-forward from its upstream; if that is not possible it MUST stop with an error and install nothing.
- **FR-010**: When its own pull brought no new commits and `/Applications/Agent Pulse.app` exists, it MUST say the app is already up to date, naming the current commit, and exit with code 0 without rebuilding. (It does not compare against the commit the installed app was built from.)
- **FR-011**: When its pull brought new commits, or the app is missing from `/Applications`, it MUST install dependencies, then run the full install (FR-004 to FR-007).
- **FR-012**: After installing it MUST wait 2 seconds and check that the app runs from `/Applications`; if not, it MUST print how to start it and exit with code 1.
- **FR-013**: On success it MUST list each new commit (short hash and subject), or name the installed commit when there were none.
- **FR-014**: A change to the update script arriving in the pull MUST NOT break the update in progress.

**Agent-driven install and update**

- **FR-015**: The README MUST offer a Quick start prompt that has a coding agent clone the repository into `~/agent-pulse`, check the requirements, ask before installing anything system-wide, install the app and check that it runs from `/Applications`, plus the same prompt as a one-line `claude` command.
- **FR-016**: The repository MUST carry agent instructions (`AGENTS.md`, imported by `CLAUDE.md`) that tell any coding agent to offer the install in a fresh clone without the app, to treat "update Agent Pulse", "update the app" or a bare "update it" as `yarn update`, and to report a refused update and ask instead of stashing, resetting or switching branches.

**Data and uninstall**

- **FR-017**: The app MUST keep its settings, state and usage history in `~/Library/Application Support/agent-pulse`, outside the app bundle, whether it runs installed, packaged elsewhere or as a `yarn dev` build.
- **FR-018**: Only one copy of Agent Pulse MUST run at a time; a second copy MUST quit and bring the running copy's panel forward.
- **FR-019**: The README MUST describe uninstalling: switch off Launch at login, quit the app, delete `/Applications/Agent Pulse.app`, and optionally delete the data folder.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a clean clone with the requirements met, two commands (`yarn install`, `yarn install-app`) leave the app running from `/Applications`.
- **SC-002**: After any install or update, exactly one copy of Agent Pulse runs.
- **SC-003**: `yarn update` on an up-to-date checkout finishes without rebuilding, in the time of one `git pull`.
- **SC-004**: An update never changes a checkout that is off `main` or has tracked changes: the commit, branch and working tree are identical before and after.
- **SC-005**: Settings and usage history are identical before and after every install and update.

## Assumptions

- The app is built locally and is not signed with a developer certificate or notarized; there is no prebuilt download. A copy built on the same Mac opens normally.
- Apple Silicon is the supported platform; Intel Macs are expected to work but are untested.
- Node.js 25 and later no longer bundle Corepack, so it is installed separately there (`npm install -g corepack`).
- The first build takes a few minutes, mostly to download Electron.
- `yarn update` uses the checkout's own Git remote and credentials; Agent Pulse adds no update server and checks for updates only when asked.
- What the data folder holds is owned elsewhere: settings in 009-settings-and-setup, collector state in 001-session-tracking, usage history in 005-token-usage, the limits probe folder in 004-plan-limits.
- Launch at login is set in Settings › General (see 009-settings-and-setup).
- **Fragile sources** (undocumented details the scripts rely on):
  - electron-builder's output folder names: `release/mac-arm64/` on Apple Silicon and `release/mac/` otherwise.
  - The process command lines matched to quit running copies: `Agent Pulse.app/Contents/MacOS/Agent Pulse` for packaged copies and `<checkout>/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron` for this checkout's dev build.
  - The exact Electron version in `electron-builder.yml`, which must match the installed `electron` package.
