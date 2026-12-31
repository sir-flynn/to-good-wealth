import { expect, it, vi } from 'vitest'
import { Backlog } from './backlog'

function card() {
  const done = new Set<object>()
  const kept = new Set<object>()
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, flush: vi.fn(),
    fenceSync: () => { const sync = {}; kept.add(sync); return sync },
    deleteSync: (sync: object) => { kept.delete(sync) },
    getSyncParameter: (sync: object) => (done.has(sync) ? 3 : 0),
  } as unknown as WebGL2RenderingContext
  return { gl, kept, finish: () => { for (const sync of kept) done.add(sync) } }
}

it('says nothing until it is asked to watch', () => {
  const backlog = new Backlog()
  backlog.drew(0)
  expect(backlog.full(1)).toBe(false)
})

it('has the page wait while the card still draws three pictures, and go on once it has caught up', () => {
  const backlog = new Backlog()
  const { gl, kept, finish } = card()
  backlog.watch(gl)
  backlog.drew(0)
  expect(backlog.full(16)).toBe(false)
  backlog.drew(16)
  expect(backlog.full(33)).toBe(false)
  backlog.drew(33)
  expect(backlog.full(50)).toBe(true)
  finish()
  expect(backlog.full(66)).toBe(false)
  expect(kept.size).toBe(0)
})

it('never waits for long, and leaves nothing on the card', () => {
  const backlog = new Backlog()
  const { gl, kept } = card()
  const stop = backlog.watch(gl)
  backlog.drew(0)
  backlog.drew(1)
  backlog.drew(2)
  expect(backlog.full(300)).toBe(true)
  expect(backlog.full(500)).toBe(false)
  backlog.drew(500)
  stop()
  expect(kept.size).toBe(0)
  expect(backlog.full(501)).toBe(false)
})
