import type { WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { deleteOnlyLinked } from './deleteLinked'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

it('deletes a shader at once when it is finished, and otherwise as soon as it is', () => {
  const ready = new Set(['done'])
  const gone: string[] = []
  const card = { getExtension: () => ({ COMPLETION_STATUS_KHR: 1 }), getProgramParameter: (program: string) => ready.has(program), deleteProgram: (program: string) => { gone.push(program) } }
  deleteOnlyLinked({ getContext: () => card } as unknown as WebGLRenderer)
  card.deleteProgram('done')
  card.deleteProgram('under way')
  vi.advanceTimersByTime(500)
  expect(gone).toEqual(['done'])
  ready.add('under way')
  vi.advanceTimersByTime(100)
  expect(gone).toEqual(['done', 'under way'])
  expect(vi.getTimerCount()).toBe(0)
})

it('leaves it all as it is where nobody can say whether a shader is finished', () => {
  const deleteProgram = vi.fn()
  const card = { getExtension: () => null, deleteProgram }
  deleteOnlyLinked({ getContext: () => card } as unknown as WebGLRenderer)
  expect(card.deleteProgram).toBe(deleteProgram)
})
