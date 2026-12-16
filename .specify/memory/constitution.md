<!--
Sync Impact Report
- Version change: template → 1.0.0 (first ratified version)
- Principles added: I. Glanceable and Out of the Way; II. Light on the Mac (NON-NEGOTIABLE);
  III. Local-First and Private (NON-NEGOTIABLE); IV. Fragile Sources Are Contained;
  V. Tested Core
- Sections added: Platform and Technical Constraints; Development Workflow; Governance
- Templates: .specify/templates/plan-template.md (Constitution Check reads this file, no edit needed) ✅
  .specify/templates/spec-template.md ✅  .specify/templates/tasks-template.md ✅
- Runtime guidance: AGENTS.md updated to require the Spec Kit workflow ✅
- Follow-up TODOs: none
-->

# Agent Pulse Constitution

Agent Pulse is a macOS menu-bar app that shows what every Claude Code (and Codex) session is doing,
which one waits for the user, and how much of the plan limits is left. These principles describe how
the app is built. Where existing code falls short of one, the gap is recorded under Complexity
Tracking in that capability's plan. New work must not add gaps, and a change that touches a gap
should close it.

## Core Principles

### I. Glanceable and Out of the Way

The app answers "which session needs me?" at a glance and otherwise stays out of the way.

- The panel is always on top but never takes focus from the app the user works in: it is shown
  inactive, and at rest it shrinks to a small pill (or a strip at the top or bottom edge).
- Opening, hovering and snapping must not interrupt typing in another app. A pointer that only
  passes over the pill does not open it.
- Every state the user must act on (a session waiting for input, a limit about to run out) is
  visible without opening anything; details are one hover or click away.
- Defaults are chosen so that a new user needs no settings; options exist only where people
  reasonably differ, and each has a sensible default.
- User-facing text (UI, README, alerts) is plain, short and concrete.

### II. Light on the Mac (NON-NEGOTIABLE)

The app runs all day and starts at login, so its background cost must stay close to zero.

- Polling, scanning and probing run in the collector utility process, never on the main process or
  in the renderer. Each source is polled no more often than its data changes in practice.
- Files are read incrementally: only bytes added since the last read are parsed.
- Expensive work (the plan-limits probe, history roll-ups) runs on a schedule that adapts to
  activity and backs off when nothing runs.
- Anything switched off costs nothing: a disabled usage provider is never fetched, and a closed
  settings window is destroyed.
- Animations are cheap: CSS keyframes on transform and opacity only, attention effects that settle
  after a while, and menu-bar frames drawn once and reused. The translucent panel repaints on every
  animated frame, so each animation must earn its cost.
- A change that adds background CPU, memory, wake-ups or child processes must say so in its plan and
  justify it under Complexity Tracking.

### III. Local-First and Private (NON-NEGOTIABLE)

- Agent Pulse reads the files Claude Code, the Claude app and Codex already keep up to date. Its own
  data (settings, state, history, the probe's folder) lives only under
  `~/Library/Application Support/agent-pulse`.
- Transcripts, prompts and local token counts never leave the Mac. There is no telemetry, no
  analytics and no server of our own.
- It never reads credentials. Provider data that needs an account (plan limits) is fetched through
  the provider's own CLI with that CLI's existing sign-in.
- The `/usage` probe is a real `claude` process isolated from the user's work: its own empty folder,
  no MCP servers, hooks switched off, `AGENT_PULSE_PROBE=1` set, no model tokens spent and no
  transcript written.
- The repository is public: code, specs, fixtures, screenshots and commit messages contain no
  personal data (names, paths with user names, account details, real transcripts).

### IV. Fragile Sources Are Contained

Agent Pulse depends on details its sources do not document (session files, the desktop app's
session store, deep links, the layout of the `/usage` screen, Codex databases).

- Each undocumented source is read by one module in `src/core`, and each such dependency is named in
  the spec of the feature that relies on it.
- Parsers tolerate unknown fields, missing files and partial writes; a source that breaks degrades
  to "unknown" or a clear message (for example "signed out"), never to a crash, a hang or wrong
  numbers shown as right.
- A fix for a changed upstream format comes with a test built on a sample of the new format.

### V. Tested Core

- Logic that parses sources, derives statuses, forecasts or schedules lives in `src/core` (or
  `src/shared`) as plain TypeScript that does not need Electron, and has Vitest tests in `test/`.
- A bug fix in that logic starts with a test that reproduces it.
- UI and Electron glue stay thin; behaviour that can be tested without them is moved out of them.

## Platform and Technical Constraints

- **Platform**: macOS 13 Ventura or later, Apple Silicon first (Intel untested). The app is built
  from source and is not signed or notarized; there is no prebuilt download.
- **Stack**: Electron, React and TypeScript, built with electron-vite and packaged with
  electron-builder; Yarn 4 through Corepack; Node.js 22.12 or later. ESLint is also the formatter.
  Vitest runs the tests.
- **Dependencies**: the app ships with no runtime npm dependencies; everything in `package.json` is a
  development dependency. Adding a runtime dependency needs a justification in the plan.
- **Layout**: `src/core` (collectors and pure logic), `src/main` (Electron main process and the
  collector worker), `src/preload`, `src/renderer` (panel, switcher, settings UI), `src/shared`
  (types and helpers used by both sides), `test/` (Vitest), `scripts/` (install, update, media).
- **User data**: settings, state and usage history live in
  `~/Library/Application Support/agent-pulse` and must survive installs and updates. A change to
  their format reads the old format or migrates it.
- **Install and update**: `yarn install-app` builds and replaces `/Applications/Agent Pulse.app`;
  `yarn update` pulls `main` and reinstalls. Both touch nothing else.

## Development Workflow

- **Spec Kit is mandatory.** All new work goes through the Spec Kit skills:
  - Features and behaviour changes: `/speckit-specify` → `/speckit-clarify` (when anything is
    unclear) → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement` →
    `/speckit-converge`, repeating implement and converge until converge reports `Converged`.
  - Bugs: `/speckit-bug-assess` → `/speckit-bug-fix` → `/speckit-bug-test`; reports go to
    `.specify/bugs/<slug>/`. A bug that turns out to be a change of intended behaviour goes through
    the feature flow instead.
- **Living specs.** Each folder in `specs/` describes one capability as it works now. `spec.md` is
  the contract; `plan.md`, `research.md`, `tasks.md` and the rest are derived from it.
  - A change to an existing capability first edits that capability's `spec.md`, then revises its
    plan and tasks and runs the rest of the flow there.
  - A new capability gets a new numbered folder from `/speckit-specify`.
  - When a delivered change alters behaviour, the spec, README and in-app text are updated in the
    same change, so the specs never describe something the app no longer does.
- **No feature branches.** Work happens on `main`; Spec Kit's `git` extension is not installed, and
  feature folders do not need a branch of the same name.
- **Quality gates** before every commit: `yarn lint`, `yarn typecheck` and `yarn test` pass. A change
  to the app is checked in the installed app (`yarn install-app`) before it is called done.
- **Commits** are small, describe one change in plain words (`Area: what changed`), and contain no
  personal data.

## Governance

- This constitution supersedes other practice in this repository. `AGENTS.md` holds runtime
  guidance for coding agents and must agree with it.
- Every plan has a Constitution Check that names each principle it touches; a violation is either
  removed or justified in Complexity Tracking. `/speckit-analyze` and `/speckit-converge` treat a
  conflict with a principle as critical.
- Amendments go through `/speckit-constitution` and carry a version: MAJOR for removing or
  redefining a principle, MINOR for a new principle or section, PATCH for wording. The Sync Impact
  Report at the top of this file records each amendment.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
