import { expect, it } from 'vitest'
import { MOST, weigh } from './weigh.mjs'

it('draws a town without three.js, and leaves room in the towns’ allowance for what is still to come', async () => {
  const [worker, page] = [await weigh('worker'), await weigh('page')]
  expect(worker.three).toEqual([])
  expect(worker.kb).toBeGreaterThan(20) // it did weigh something
  expect(worker.kb + page.kb).toBeLessThan(MOST)
}, 60_000)
