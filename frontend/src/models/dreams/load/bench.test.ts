import { expect, it } from 'vitest'
import { createBench } from './bench'

const at = (after: number, work: () => void) => new Promise<() => void>((resolve) => setTimeout(resolve, after, work))

function setUp() {
  const made: string[] = []
  return { bench: createBench(0), made, make: (what: string) => () => { made.push(what) } }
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

/** Something in so many pieces, which notes each, and does something after one of them. */
const pieces = (made: string[], what: string, count: number, after: Record<number, () => void> = {}) => function* () {
  for (let i = 1; i <= count; i++) {
    made.push(`${what} ${i}`)
    after[i]?.()
    yield
  }
  made.push(what)
}

it('lets what is wanted at once go between two pieces of something larger', async () => {
  const { bench, made, make } = setUp()
  let causeways: Promise<boolean> | null = null
  const first = bench.take(1, Promise.resolve(pieces(made, 'rooms', 3, { 1: () => { causeways = bench.take(2, Promise.resolve(make('causeways'))) } })))
  const second = bench.take(3, Promise.resolve(pieces(made, 'close', 1)))
  expect(await Promise.all([first, second])).toEqual([true, true])
  expect(await causeways).toBe(true)
  expect(made).toEqual(['rooms 1', 'causeways', 'rooms 2', 'rooms 3', 'rooms', 'close 1', 'close'])
})

it('leaves off between two pieces once nobody wants the rest, and after a failure goes on to the next', async () => {
  const { bench, made, make } = setUp()
  const dropped = bench.take(1, Promise.resolve(pieces(made, 'rooms', 3, { 2: () => bench.drop(1) })))
  const failed = bench.take(2, Promise.resolve(pieces(made, 'close', 3, { 1: () => { throw new Error('broken') } })))
  expect(await dropped).toBe(false)
  await expect(failed).rejects.toThrow('broken')
  expect(await bench.take(1, at(0, make('again')))).toBe(true)
  expect(made).toEqual(['rooms 1', 'rooms 2', 'close 1', 'again'])
})
