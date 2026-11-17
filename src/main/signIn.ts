import { existsSync } from 'node:fs'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { app, dialog, shell } from 'electron'
import { findClaudeBinary } from '../core/usageProbe'

/** How long to wait for the sign-in to finish before giving up on refreshing by ourselves. */
const WAIT_MS = 15 * 60_000

const quote = (text: string) => `'${text.replaceAll('\'', `'\\''`)}'`

let watching: NodeJS.Timeout | undefined

/**
 * Opens Terminal running `claude auth login`: a `.command` file opens in Terminal without the
 * Automation permission that scripting Terminal needs. When the sign-in succeeds, the script leaves a
 * marker file, and `onSignedIn` runs so the limits come back without waiting for the next probe.
 */
export const signInClaude = async (onSignedIn: () => void): Promise<void> => {
  const dir = join(app.getPath('userData'), 'sign-in')
  const marker = join(dir, 'signed-in')
  const script = join(dir, 'Sign in to Claude Code.command')
  await mkdir(dir, { recursive: true })
  await rm(marker, { force: true })
  const bin = await findClaudeBinary() ?? 'claude'
  await writeFile(script, [
    '#!/bin/zsh',
    'clear',
    'echo "Agent Pulse: signing Claude Code in, so it can read your plan limits."',
    'echo',
    `if ${quote(bin)} auth login; then`,
    `  touch ${quote(marker)}`,
    '  echo',
    '  echo "Signed in. Agent Pulse is reading your limits; you can close this window."',
    'fi',
    '',
  ].join('\n'), { mode: 0o755 })
  const error = await shell.openPath(script)
  if (error) {
    void dialog.showMessageBox({
      type: 'info',
      message: 'Sign in to Claude Code',
      detail: 'Agent Pulse could not open Terminal. Run this in a terminal, and the limits come back once you are signed in:\n\nclaude auth login',
    })
    return
  }

  // A cheap check every few seconds, only while a sign-in is under way.
  clearInterval(watching)
  const started = Date.now()
  watching = setInterval(() => {
    const done = existsSync(marker)
    if (!done && Date.now() - started < WAIT_MS) return
    clearInterval(watching)
    if (done) onSignedIn()
  }, 3000)
}
