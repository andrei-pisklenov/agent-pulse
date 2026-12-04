import { basename, sep } from 'node:path'
import type { DesktopSession } from './desktopSessions.js'
import type { LiveSession } from './liveSessions.js'
import type { RawStatus, SessionStatus } from './types.js'

/** What the tracker remembers about a session between polls (persisted across app restarts). */
export interface TrackState {
  raw: RawStatus
  /** When the current raw status began. */
  rawSince: number
  /** Set when a turn ended (busy → idle) and the session has not been opened since. */
  finishedAt: number | null
  /** Idle, but still waiting on background tasks it started. */
  background?: boolean
  /** When the last background task ended while the session sat idle. */
  backgroundEndedAt?: number | null
}

export interface Derived {
  state: TrackState
  status: SessionStatus
  statusSince: number
  /** Background tasks of a session that looks idle but is still working; null otherwise. */
  background: number | null
}

/**
 * A finished task wakes Claude up a moment later. Until then the session stays "running", so it
 * doesn't flash "finished" (and play the sound) between the task ending and the next turn.
 */
export const BACKGROUND_GRACE_MS = 15_000

/** `background`: open background tasks, or null while they are not known yet (keeps the last state). */
export const deriveStatus = (
  prev: TrackState | undefined,
  live: LiveSession,
  desktop: DesktopSession | undefined,
  now: number,
  background: number | null = 0,
): Derived => {
  const since = live.statusUpdatedAt || now
  if (live.status !== 'idle') {
    return { state: { raw: live.status, rawSince: since, finishedAt: null }, status: live.status, statusSince: since, background: null }
  }
  const pending = background ?? (prev?.background ? 1 : 0)
  if (pending > 0) {
    return {
      state: { raw: 'idle', rawSince: since, finishedAt: null, background: true },
      status: 'busy',
      statusSince: since,
      background: background ?? 0,
    }
  }
  const endedAt = prev?.background ? now : prev?.backgroundEndedAt ?? null
  if (endedAt !== null && now - endedAt < BACKGROUND_GRACE_MS) {
    return {
      state: { raw: 'idle', rawSince: since, finishedAt: null, backgroundEndedAt: endedAt },
      status: 'busy',
      statusSince: since,
      background: 0,
    }
  }
  let finishedAt = prev?.finishedAt ?? null
  if (prev && prev.raw === 'busy') finishedAt = since
  // The background work ended without a new turn: that ends the work the last turn left running.
  if (endedAt !== null) finishedAt = endedAt
  // Opening the session in the desktop app counts as reading it.
  if (finishedAt !== null && desktop && desktop.lastFocusedAt > finishedAt) finishedAt = null
  return {
    state: { raw: 'idle', rawSince: since, finishedAt },
    status: finishedAt === null ? 'idle' : 'finished',
    statusSince: finishedAt ?? since,
    background: null,
  }
}

/** Folder name for a working directory; worktrees show their repository's name. */
export const projectName = (cwd: string): string => {
  const marker = `${sep}.claude${sep}worktrees${sep}`
  const i = cwd.indexOf(marker)
  return basename(i >= 0 ? cwd.slice(0, i) : cwd) || cwd
}

const ORDER: Record<SessionStatus, number> = { waiting: 0, busy: 1, finished: 2, idle: 3, ended: 4 }

/** Needs-input first (longest waiting on top), then running, finished, idle and ended (newest first). */
export const compareSessions = (
  a: { status: SessionStatus, statusSince: number },
  b: { status: SessionStatus, statusSince: number },
): number => {
  if (a.status !== b.status) return ORDER[a.status] - ORDER[b.status]
  return a.status === 'waiting' ? a.statusSince - b.statusSince : b.statusSince - a.statusSince
}
