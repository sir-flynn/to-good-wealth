import { expect, it } from 'vitest'
import { createBench } from './bench'

const at = (after: number, work: () => void) => new Promise<() => void>((resolve) => setTimeout(resolve, after, work))

function setUp() {
  const made: string[] = []
  return { bench: createBench(), made, make: (what: string) => () => { made.push(what) } }
}

it('makes one thing after another, whichever has arrived first', async () => {
  const { bench, made, make } = setUp()
  const done = await Promise.all([bench.take(1, at(30, make('slow'))), bench.take(2, at(0, make('quick'))), bench.take(3, at(0, make('next')))])
  expect(done).toEqual([true, true, true])
  expect(made).toEqual(['quick', 'next', 'slow'])
})

it('leaves out what was dropped while something else was made, or before it had arrived', async () => {
  const { bench, made, make } = setUp()
  const first = bench.take(1, at(0, () => {
    made.push('first')
    setTimeout(() => bench.drop(2)) // a message that came in meanwhile, to be read only now
  }))
  const second = bench.take(2, at(0, make('second')))
  const third = bench.take(3, at(20, make('third')))
  bench.drop(3)
  expect(await Promise.all([first, second, third, bench.take(4, at(0, make('fourth')))])).toEqual([true, false, false, true])
  expect(made).toEqual(['first', 'fourth'])
})

it('goes on after a failure, and forgets what was dropped too late', async () => {
  const { bench, made, make } = setUp()
  await expect(bench.take(1, Promise.reject(new Error('offline')))).rejects.toThrow('offline')
  await expect(bench.take(2, at(0, () => { throw new Error('broken') }))).rejects.toThrow('broken')
  bench.drop(3)
  expect(await bench.take(3, at(0, make('third')))).toBe(true)
  expect(made).toEqual(['third'])
})
