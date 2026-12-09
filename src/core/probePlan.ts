/** When a provider's plan limits were last read, and what has happened since. */
export interface ProbeTrack {
  /** ms epoch of the last probe; null before the first. */
  lastAt: number | null
  /** A session of this provider was running at some point since the last probe. */
  active: boolean
  /** Reset times of the limits the last probe read. */
  resetsAt: (number | null)[]
  /** Index into AUTO_STEPS_MS of the wait before the last probe (automatic checks only). */
  step: number
}

const MIN = 60_000

/** With a fixed interval, limits are read every `everyMs` while something runs, at least every `idleMs` otherwise. */
export const IDLE_PROBE_MS = 20 * MIN

/**
 * Automatic checks: the waits between probes. Each probe moves one step: down while sessions
 * run, to one check a minute, and up while nothing runs, to one every 20 minutes.
 */
export const AUTO_STEPS_MS = [1, 2, 3, 4, 5, 10, 20].map(m => m * MIN)
/** Work starting after a quiet spell waits at most this step (4 minutes) for its first check. */
const ACTIVE_TOP_STEP = 3
/** The step of the first probe, made at startup: 5 minutes, so the next wait is 4 or 10. */
export const AUTO_START_STEP = 4

export const newProbeTrack = (): ProbeTrack => ({ lastAt: null, active: false, resetsAt: [], step: AUTO_START_STEP })

/** The step of the next wait, from what happened since the last probe. */
const nextStep = (track: ProbeTrack): number => track.active
  ? Math.max(0, Math.min(track.step - 1, ACTIVE_TOP_STEP))
  : Math.min(track.step + 1, AUTO_STEPS_MS.length - 1)

/** Timers drift by a few hundred ms; a probe this close to due counts as due. */
const SLACK_MS = 5_000

/**
 * Whether a provider's limits are worth reading now. `everyMs` is the chosen fixed interval, or
 * null for automatic checks. Use only changes while that provider's sessions run, so idle
 * stretches are probed rarely; a limit that has just reset is read again so its bar drops right
 * away. Use on other devices or the web still shows up within 20 minutes (or `everyMs`, if longer).
 */
export const probeDue = (track: ProbeTrack, everyMs: number | null, now: number, idleMs = IDLE_PROBE_MS): boolean => {
  if (track.lastAt === null) return true
  const since = now - track.lastAt + SLACK_MS
  const wait = everyMs === null
    ? AUTO_STEPS_MS[nextStep(track)] ?? IDLE_PROBE_MS
    : track.active ? everyMs : Math.max(idleMs, everyMs)
  if (since >= wait) return true
  return track.resetsAt.some(at => at !== null && at > track.lastAt! && at <= now)
}

/** The track after a probe at `now` read limits that reset at `resetsAt`. The first probe keeps the start step. */
export const probed = (track: ProbeTrack, now: number, resetsAt: (number | null)[]): ProbeTrack =>
  ({ lastAt: now, active: false, resetsAt, step: track.lastAt === null ? track.step : nextStep(track) })
