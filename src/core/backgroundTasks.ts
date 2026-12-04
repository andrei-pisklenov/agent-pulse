/**
 * Background work a Claude Code session started and is still waiting on: commands run with
 * `run_in_background`, background agents and workflows, and Monitors with a timeout. Claude Code
 * records a launch in the tool result and an end as a `<task-notification>` with a status, both in
 * the session's main transcript. Its status file only says the session is idle meanwhile.
 */

/** A task with no end seen after this long is treated as lost. */
const MAX_AGE_MS = 24 * 3_600_000

export interface TaskLaunch {
  id: string
  at: number
  /** Monitors stop on their own when their timeout runs out. */
  until: number | null
}

export interface TaskLine {
  launch: TaskLaunch | null
  ended: string[]
}

const NOTIFICATION = /<task-notification>([\s\S]*?)<\/task-notification>/g
const TASK_ID = /<task-id>([\w-]+)<\/task-id>/
// A notification without a status is a Monitor event, not an end.
const STATUS = /<status>(\w+)<\/status>/

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null)

const launchOf = (r: Record<string, unknown>, at: number): TaskLaunch | null => {
  // Bash, including a foreground command that was moved to the background.
  const bash = str(r.backgroundTaskId)
  if (bash) return { id: bash, at, until: null }
  if (r.status === 'async_launched') {
    // Agent (agentId) or Workflow (taskId).
    const id = str(r.agentId) ?? str(r.taskId)
    return id ? { id, at, until: null } : null
  }
  // Monitor: a persistent one watches indefinitely and isn't work Claude waits for.
  const monitor = str(r.taskId)
  if (monitor && typeof r.timeoutMs === 'number' && r.persistent === false) return { id: monitor, at, until: at + r.timeoutMs }
  return null
}

// Launch results carry one of these fragments. One regex is several times faster than separate
// includes() calls here: transcripts run to gigabytes, and every line goes through this check.
const LAUNCH_HINT = /"(?:backgroundTaskId|task_id)":"|"status":"async_launched"|"persistent":false/
// Launch lines stay well under this (the largest seen is ~20 KB, an agent with a long prompt);
// big lines are file reads and command output.
const MAX_LAUNCH_LINE = 256 * 1024

/** Pulls background task launches and ends out of one transcript line. */
export const parseTaskLine = (line: string): TaskLine | null => {
  // Request copies repeat what the other lines already say, and can be huge.
  if (line.startsWith('{"type":"api-request-blob"')) return null
  const result: TaskLine = { launch: null, ended: [] }
  // Ends are read straight from the raw line: the tags survive JSON escaping, so no parse is needed.
  if (line.includes('<task-notification>')) {
    for (const m of line.matchAll(NOTIFICATION)) {
      const body = m[1]!
      const id = TASK_ID.exec(body)?.[1]
      if (id && STATUS.test(body)) result.ended.push(id)
    }
  }
  if (line.length < MAX_LAUNCH_LINE && LAUNCH_HINT.test(line)) {
    try {
      const d = JSON.parse(line) as Record<string, unknown>
      const r = d.toolUseResult
      const at = typeof d.timestamp === 'string' ? Date.parse(d.timestamp) : NaN
      if (typeof r === 'object' && r !== null) {
        const record = r as Record<string, unknown>
        if (!Number.isNaN(at)) result.launch = launchOf(record, at)
        // TaskStop.
        const stopped = str(record.task_id)
        if (stopped && typeof record.message === 'string') result.ended.push(stopped)
      }
    } catch {
      // Not JSON: ignore.
    }
  }
  return result.launch || result.ended.length ? result : null
}

/** Open background tasks per session, fed line by line from main transcripts. */
export class BackgroundTasks {
  private readonly open = new Map<string, Map<string, TaskLaunch>>()

  record(sessionId: string, line: TaskLine): void {
    let tasks = this.open.get(sessionId)
    if (line.launch) {
      if (!tasks) this.open.set(sessionId, tasks = new Map())
      tasks.set(line.launch.id, line.launch)
    }
    // Only ids this session launched: tool output can quote other sessions' notifications.
    if (tasks) for (const id of line.ended) tasks.delete(id)
  }

  /** Tasks still running: launched by the current process (`since`) and not ended, timed out or lost. */
  count(sessionId: string, since: number, now: number): number {
    const tasks = this.open.get(sessionId)
    if (!tasks) return 0
    let n = 0
    for (const [id, t] of tasks) {
      if ((t.until !== null && t.until <= now) || now - t.at > MAX_AGE_MS) tasks.delete(id)
      else if (t.at >= since) n += 1
    }
    return n
  }
}
