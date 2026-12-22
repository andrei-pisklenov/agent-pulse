# Research: Claude Plan Limits

Decisions visible in the code comments and commit history of the plan-limits feature.

## 1. Read limits from the `/usage` screen in a pseudo-terminal

- **Decision**: Start the person's `claude` CLI under macOS `script` (a pseudo-terminal), type `/usage` and parse what the screen shows.
- **Rationale**: Plan limits exist in no local file. Going through the CLI reuses Claude Code's own sign-in, spends no model tokens and writes no transcript (`src/core/usageProbe.ts`). `script` needs real pipes, which Node's stdio sockets are not, hence the `cat | script … | cat` wrapper.
- **Alternatives considered**: Reading Claude Code's credentials and calling the service directly is ruled out by constitution III (never read credentials).

## 2. Answer the trust prompt by reading the marker, not by a blind Enter

- **Decision**: Replay the terminal output into the lines it leaves on screen (`renderScreen`), find which option the `❯` marker is on (`trustPromptSelection`), press Enter only on "Yes", else press Down and wait for the repaint (commit "Probe: pick "Yes" in the folder trust prompt by reading the selection", 2026-11-05).
- **Rationale**: Newer Claude Code versions list "No, exit" first and pre-select it, so a blind Enter declined the prompt and the bars stayed empty. Claude Code 2.1.317 moves the marker by cursor movement alone, so flattened text cannot tell the options apart.
- **Alternatives considered**: A blind Enter, as at first; it broke when the default option changed.

## 3. Start the probe without MCP servers and hooks

- **Decision**: `--strict-mcp-config` and `--settings '{"disableAllHooks":true}'`, plus `AGENT_PULSE_PROBE=1` so a person's own hooks can skip it (commit "Performance: cheaper animations and lighter, rarer limit probes", 2026-11-10).
- **Rationale**: `/usage` needs neither, and the probe was starting an MCP server on every run.
- **Alternatives considered**: A bare `claude`, which made each probe slower and heavier.

## 4. Adaptive check schedule

- **Decision**: Each check moves the wait one step along 1, 2, 3, 4, 5, 10, 20 minutes: down while sessions work, up while nothing runs; work after a quiet spell is checked within 4 minutes; "Automatically" is the default (commit "Limits: check automatically, more often while sessions run", 2026-12-09).
- **Rationale**: Limits only move while that provider's sessions run (`src/main/worker.ts`), so idle stretches need few checks while busy stretches need fresh numbers. Background tasks alone (tests, builds) don't use the plan.
- **Alternatives considered**: A fixed 5-minute default (2026-11-04), then 5 minutes while sessions run and 20 otherwise (2026-11-10). Fixed intervals stay available as options; installs on the old 5-minute default move to automatic, other picked intervals are kept (`src/main/settings.ts`).

## 5. Re-read a limit right after it resets

- **Decision**: A check is due whenever a reset time read last time has passed since then (`src/core/probePlan.ts`).
- **Rationale**: Without it, a reset bar would stay full for up to 20 minutes after the reset.

## 6. Detect a signed-out Claude Code instead of timing out

- **Decision**: When `/usage` shows only the session cost, wait 4 seconds for bars, then ask `claude auth status` (commit "Probe: say when Claude Code is signed out instead of timing out", 2026-11-17; "Estimated cost:" added 2026-12-11).
- **Rationale**: An expired sign-in leaves `/usage` without bars, and the screen doesn't say why; the probe used to wait 30 seconds and report a timeout.
- **Alternatives considered**: Waiting for the timeout (previous behaviour).

## 7. Sign in through a `.command` file

- **Decision**: Write `Sign in to Claude Code.command` running `claude auth login` and open it; the script leaves a marker file on success, watched every 3 seconds for up to 15 minutes (commit "Limits: a Sign in button when Claude Code is signed out", 2026-11-17).
- **Rationale**: A `.command` file opens in Terminal without the Automation permission that scripting Terminal needs (`src/main/signIn.ts`); the marker lets the limits come back without waiting for the next probe.
- **Alternatives considered**: Scripting Terminal through Apple Events, which needs an extra permission.

## 8. Keep the last good numbers when a check fails

- **Decision**: A failed check keeps the previous limits and attaches the error, unless the failure is a sign-out (`src/core/collector.ts`).
- **Rationale**: A one-off timeout should not blank the bars; a sign-out makes the old numbers stale for good.

## 9. Tolerate markers inside the bars

- **Decision**: Between label and percent, skip anything that is not a letter or digit (commit "Limits: read /usage bars with the elapsed-time marker", 2026-12-11).
- **Rationale**: Claude Code 2.1.341 draws a `┃` elapsed-time marker inside each bar, so no bar parsed and every check timed out. Refusing letters and digits keeps a number from later text from being taken as the percentage.
- **Badges** (2026-12-22): Claude Code 2.1.354 prints a promotion badge after the label ("· 2x", "· Up to 2x"). Only that shape is allowed there, for the same reason.
- **Per-model bars alone are a failed read**: the Fable bar had no badge and still parsed, so the check looked successful and replaced the last good numbers with nothing.

## 10. Linear pace forecast

- **Decision**: Use so far divided by time elapsed in the window, extrapolated to the reset; no forecast before 1 % of the window has passed (`src/core/forecast.ts`).
- **Rationale**: Simple, explainable ("runs out Thu 11:40"), and stable enough once a little of the window has passed.
