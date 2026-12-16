# Specifications

Agent Pulse is developed with [Spec Kit](https://github.com/github/spec-kit). Each folder below describes one
capability of the app **as it works now** (living specs): `spec.md` is the contract (what and why), and `plan.md`,
`tasks.md`, `research.md` and `data-model.md` are derived from it (how). All of them are governed by the
[constitution](../.specify/memory/constitution.md).

| Folder | Capability |
| --- | --- |
| [001-session-tracking](001-session-tracking/spec.md) | Finds Claude Code sessions in the terminal, the Claude app and VS Code. Works out whether each needs input, is running, has finished or is idle. Shows what a waiting session asks, snoozes, times waits, and opens a session with a click. |
| [002-panel-and-pill](002-panel-and-pill/spec.md) | The always-on-top panel: a pill at rest, opened by hover intent, which snaps to edges and turns into a strip at the top or bottom. It can match the Dock's size. Also themes, row density, strip styles and placement. |
| [003-menu-bar-icon](003-menu-bar-icon/spec.md) | The menu-bar icon with counts: the crab's moods and dances and the other icons, as template images. Also the menu-bar menu. |
| [004-plan-limits](004-plan-limits/spec.md) | Claude plan limits read from a hidden `/usage` probe on a schedule that adapts to activity. Signed-out detection and Sign in, plus the pace forecast. |
| [005-token-usage](005-token-usage/spec.md) | Tokens per session, today and this limit week. 30-day daily history and a chart per provider on the Usage page. |
| [006-alerts](006-alerts/spec.md) | Alerts when a session needs input (with a hold-back delay) and a sound when one finishes. Quiet hours, and limit warnings. |
| [007-quick-switcher](007-quick-switcher/spec.md) | The ⌃⌥C quick switcher and the ⌃⌥P panel shortcut, including rebinding them and detecting conflicts. |
| [008-codex](008-codex/spec.md) | Running Codex Desktop tasks, Codex limits and token totals, and the usage-provider switches. |
| [009-settings-and-setup](009-settings-and-setup/spec.md) | The settings window and the Setup page with its permission tests. Also the first-launch welcome guide, launch at login and `settings.json`. |
| [010-install-and-update](010-install-and-update/spec.md) | Building and installing from source (`yarn install-app`), updating (`yarn update`), the agent-driven Quick start, and uninstalling. |
| [011-background-tasks](011-background-tasks/spec.md) | A session whose background commands, agents or workflows still run stays running, marked "in background". |

## How to change something

- **A change to one of these capabilities**: point Spec Kit at the folder by writing
  `{"feature_directory": "specs/NNN-name"}` to `.specify/feature.json`, edit its `spec.md` first, then run
  `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze`, `/speckit-implement` and `/speckit-converge` on that folder.
- **A new capability**: run `/speckit-specify`, which creates the next numbered folder here.
- **A bug** (the app doesn't do what a spec says): `/speckit-bug-assess`, `/speckit-bug-fix`, `/speckit-bug-test`.

These specs were written after the fact, from the code, tests and commit history as of 2026-12-16. Where a plan's
Constitution Check shows ⚠️, the gap is real and recorded under Complexity Tracking. Closing it is follow-up work.
