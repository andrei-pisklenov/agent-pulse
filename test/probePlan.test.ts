import { describe, expect, it } from 'vitest'
import { AUTO_START_STEP, AUTO_STEPS_MS, IDLE_PROBE_MS, newProbeTrack, probeDue, probed, type ProbeTrack } from '../src/core/probePlan.js'

const MIN = 60_000
const EVERY = 5 * MIN

const track = (patch: Partial<ProbeTrack>): ProbeTrack => ({ ...newProbeTrack(), lastAt: 0, ...patch })

describe('probeDue with a fixed interval', () => {
  it('probes right away the first time', () => {
    expect(probeDue(newProbeTrack(), EVERY, 0)).toBe(true)
  })

  it('keeps the normal interval while sessions run', () => {
    const t = track({ active: true })
    expect(probeDue(t, EVERY, 2 * MIN)).toBe(false)
    expect(probeDue(t, EVERY, EVERY - 1000)).toBe(true)
  })

  it('waits for the idle interval when nothing ran', () => {
    const t = track({})
    expect(probeDue(t, EVERY, 10 * MIN)).toBe(false)
    expect(probeDue(t, EVERY, IDLE_PROBE_MS)).toBe(true)
  })

  it('reads a limit again once it has reset', () => {
    const t = track({ resetsAt: [8 * MIN, null] })
    expect(probeDue(t, EVERY, 7 * MIN)).toBe(false)
    expect(probeDue(t, EVERY, 9 * MIN)).toBe(true)
  })

  it('never probes less often than the chosen interval when it is longer than the idle one', () => {
    expect(probeDue(track({}), 30 * MIN, 25 * MIN)).toBe(false)
  })
})

describe('automatic checks', () => {
  /** Runs probes back to back, each as soon as it is due, and returns the waits in minutes. */
  const waits = (start: ProbeTrack, activity: boolean[]): number[] => {
    let t = start
    const out: number[] = []
    for (const active of activity) {
      t = { ...t, active }
      let now = t.lastAt!
      while (!probeDue(t, null, now)) now += 1000
      out.push(Math.round((now - t.lastAt!) / MIN))
      t = probed(t, now, [])
    }
    return out
  }

  it('probes right away the first time', () => {
    expect(probeDue(newProbeTrack(), null, 0)).toBe(true)
  })

  it('checks more often while sessions run, down to once a minute', () => {
    expect(waits(track({}), [true, true, true, true, true, true])).toEqual([4, 3, 2, 1, 1, 1])
  })

  it('backs off when everything is done, up to 20 minutes', () => {
    expect(waits(track({ step: 0 }), [false, false, false, false, false, false, false])).toEqual([2, 3, 4, 5, 10, 20, 20])
  })

  it('checks within 4 minutes when work starts after a quiet spell', () => {
    const idle = track({ step: AUTO_STEPS_MS.length - 1 })
    expect(probeDue(idle, null, 4 * MIN)).toBe(false)
    expect(probeDue({ ...idle, active: true }, null, 4 * MIN)).toBe(true)
  })

  it('follows the startup probe with 4 minutes while working, 10 when idle', () => {
    expect(AUTO_STEPS_MS[AUTO_START_STEP]).toBe(5 * MIN)
    const first = probed(newProbeTrack(), 0, [])
    expect(waits(first, [true])).toEqual([4])
    expect(waits(first, [false])).toEqual([10])
  })

  it('reads a limit again once it has reset', () => {
    const t = track({ step: AUTO_STEPS_MS.length - 1, resetsAt: [8 * MIN] })
    expect(probeDue(t, null, 7 * MIN)).toBe(false)
    expect(probeDue(t, null, 9 * MIN)).toBe(true)
  })
})
