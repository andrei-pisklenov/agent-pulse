import { describe, expect, it } from 'vitest'
import { BackgroundTasks, parseTaskLine } from '../src/core/backgroundTasks.js'

const AT = '2026-12-04T12:00:00.000Z'
const T = Date.parse(AT)

// Shapes as Claude Code writes them to the main transcript.
const result = (toolUseResult: object) => JSON.stringify({
  type: 'user', timestamp: AT, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'ok' }] }, toolUseResult,
})
const notification = (id: string, status: string | null) =>
  `<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>toolu_1</tool-use-id>\n${status ? `<status>${status}</status>\n` : ''}<summary>Done</summary>\n</task-notification>`
const userText = (text: string) => JSON.stringify({ type: 'user', timestamp: AT, origin: { kind: 'task-notification' }, message: { role: 'user', content: text } })
const queued = (text: string) => JSON.stringify({ type: 'queue-operation', operation: 'enqueue', timestamp: AT, content: text })

describe('parseTaskLine', () => {
  it('reads background command launches, including commands moved to the background', () => {
    expect(parseTaskLine(result({ stdout: '', backgroundTaskId: 'b1', backgroundOutputPath: '/tmp/b1.output' }))?.launch)
      .toEqual({ id: 'b1', at: T, until: null })
    expect(parseTaskLine(result({ stdout: '', backgroundTaskId: 'b2', timedOutAfterMs: 120000 }))?.launch?.id).toBe('b2')
  })

  it('reads background agent and workflow launches', () => {
    expect(parseTaskLine(result({ isAsync: true, status: 'async_launched', agentId: 'a1', description: 'Review' }))?.launch?.id).toBe('a1')
    expect(parseTaskLine(result({ status: 'async_launched', taskId: 'w1', taskType: 'local_workflow' }))?.launch?.id).toBe('w1')
  })

  it('counts a Monitor until its timeout, and never a persistent one', () => {
    expect(parseTaskLine(result({ taskId: 'm1', timeoutMs: 60_000, persistent: false }))?.launch).toEqual({ id: 'm1', at: T, until: T + 60_000 })
    expect(parseTaskLine(result({ taskId: 'm2', timeoutMs: 0, persistent: true }))).toBeNull()
  })

  it('reads ends from notifications on user and queue lines, and from TaskStop', () => {
    expect(parseTaskLine(userText(notification('b1', 'completed')))?.ended).toEqual(['b1'])
    expect(parseTaskLine(queued(notification('b1', 'failed') + notification('a1', 'killed')))?.ended).toEqual(['b1', 'a1'])
    expect(parseTaskLine(result({ message: 'Successfully stopped task: b1', task_id: 'b1', task_type: 'local_bash' }))?.ended).toEqual(['b1'])
  })

  it('does not take a Monitor event for an end', () => {
    expect(parseTaskLine(userText(notification('m1', null)))).toBeNull()
  })

  it('ignores ordinary lines and tool results', () => {
    expect(parseTaskLine(result({ stdout: 'hi', stderr: '' }))).toBeNull()
    expect(parseTaskLine('{"type":"assistant","message":{"content":"backgroundTaskId"}}')).toBeNull()
  })
})

describe('BackgroundTasks', () => {
  const launch = (id: string, at = T, until: number | null = null) => ({ launch: { id, at, until }, ended: [] })

  it('counts launched tasks until they end', () => {
    const tasks = new BackgroundTasks()
    tasks.record('s', launch('b1'))
    tasks.record('s', launch('a1'))
    expect(tasks.count('s', 0, T)).toBe(2)
    tasks.record('s', { launch: null, ended: ['b1'] })
    expect(tasks.count('s', 0, T)).toBe(1)
  })

  it('ignores ends of tasks another session launched', () => {
    const tasks = new BackgroundTasks()
    tasks.record('s', launch('b1'))
    tasks.record('other', { launch: null, ended: ['b1'] })
    expect(tasks.count('s', 0, T)).toBe(1)
  })

  it('drops tasks from an earlier process, Monitors past their timeout and tasks lost for a day', () => {
    const tasks = new BackgroundTasks()
    tasks.record('s', launch('old', T - 10))
    tasks.record('s', launch('m1', T, T + 1000))
    tasks.record('s', launch('b1', T))
    expect(tasks.count('s', T, T + 500)).toBe(2)
    expect(tasks.count('s', T, T + 1000)).toBe(1)
    expect(tasks.count('s', T, T + 25 * 3_600_000)).toBe(0)
  })
})
