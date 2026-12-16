# Implementation Plan: Install and Update from Source

**Branch**: none (living spec on main) | **Date**: 2026-11-04 | **Spec**: [spec.md](./spec.md)

## Summary

Agent Pulse has no prebuilt download, so installing means building from the checkout. `yarn
install-app` runs `yarn package` (electron-vite build, then `electron-builder --mac --dir`) and then
`scripts/install-app.sh`, which picks the output folder for the Mac's architecture, quits running
copies with `pkill -f`, replaces `/Applications/Agent Pulse.app` with `ditto` and opens it. `yarn
update` runs `scripts/update.sh`: it refuses off `main` or with tracked changes, fast-forwards `main`,
and reinstalls (`yarn install`, `yarn install-app`) only when something came in or the app is missing,
then checks the app runs and lists the new commits. The README's Quick start and `AGENTS.md` let any
coding agent do the same. The app keeps its data in a fixed folder outside the bundle, so installs
never touch it.

## Technical Context

**Language/Version**: POSIX `sh` scripts; TypeScript 6, Electron 45, React 19 for the app being built

**Primary Dependencies**: Git; Node.js 22.12 or later (`engines`); Yarn 4.17.1 (`packageManager`, through Corepack); electron-vite 6; electron-builder 26.18.0 with `electronVersion: 45.0.0`; macOS `pkill`, `pgrep`, `ditto`, `open`

**Storage**: none of its own; the app's data folder `~/Library/Application Support/agent-pulse` is set in `src/main/index.ts` and left untouched by both scripts

**Testing**: no automated tests (shell glue with no parsing or status logic); checked by running the scripts and `pgrep -fl "/Applications/Agent Pulse.app"`

**Target Platform**: macOS 13 or later, Apple Silicon first (Intel untested, output in `release/mac/`)

**Project Type**: desktop-app (build and install tooling)

**Performance Goals**: no background cost at all: nothing runs unless the person runs a script; the install waits 1 s after quitting old copies, the update waits 2 s before checking the app runs; an up-to-date `yarn update` costs one `git pull`

**Constraints**: touch only `/Applications/Agent Pulse.app` and the checkout's build folders (`out/`, `release/`, `node_modules/`); never stash, reset or switch branches; unsigned and not notarized

**Scale/Scope**: one Mac, one checkout, one installed copy

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Glanceable and Out of the Way** ✅ One command to install, one to update, or a pasted prompt; messages say in one line what happened or why nothing did.
- **II. Light on the Mac** ✅ There is no updater, daemon or update check in the app; the scripts run only when asked and leave exactly one copy running.
- **III. Local-First and Private** ✅ The app is built on the Mac from the public repository; the only network use is the person's own `git pull` and dependency download. The data folder is never read or changed by the scripts, and the app writes only inside it.
- **IV. Fragile Sources Are Contained** ✅ The builder's output folder names and the process command lines used to quit copies live only in `scripts/install-app.sh`; the spec names them.
- **V. Tested Core** ✅ (not applicable) No parsing, status or scheduling logic is involved; nothing here belongs in `src/core`.
- **Platform: Install and update** ✅ `yarn install-app` replaces `/Applications/Agent Pulse.app`; `yarn update` pulls `main` and reinstalls; both touch nothing else.
- **Platform: User data** ✅ Settings, state and history live in `~/Library/Application Support/agent-pulse` and survive installs and updates.

## Project Structure

### Documentation (this feature)

```text
specs/010-install-and-update/
├── spec.md       # What install, update, Quick start and uninstall do (the contract)
├── plan.md       # This file
├── research.md   # Decisions taken while building it
└── tasks.md      # Delivered tasks (all done)
```

### Source Code (repository root)

```text
package.json             # engines, packageManager, scripts: package, install-app, update, dev
electron-builder.yml     # appId, productName, exact electronVersion, LSUIElement, output folder
scripts/
├── install-app.sh       # quit running copies, replace /Applications/Agent Pulse.app, start it
└── update.sh            # refuse off main / with tracked changes, pull --ff-only, reinstall, list commits
src/main/index.ts        # fixed data folder (setPath userData), single-instance lock, login item only when packaged
README.md                # Quick start prompt, Install, update and uninstall steps
AGENTS.md                # install offer, meaning of "update it", running in development
CLAUDE.md                # imports AGENTS.md
```

**Structure Decision**: Install and update are shell scripts under `scripts/`, called through
`package.json` scripts so a person and an agent run the same steps. The only app code involved is in
`src/main/index.ts` (data folder, single instance, login item); the agent-facing instructions live in
`AGENTS.md`, the user-facing ones in the README.

## Complexity Tracking

No violations to justify.
