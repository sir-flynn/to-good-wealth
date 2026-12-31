import { expect, it } from 'vitest'
import { mapBytes } from './memory'

const MB = 1e6
const square = (side: number) => [side, side] as const
const LAND = square(512)
const seven = (near: number, world: number, worldRelief: number, cloud: number, squeezed: boolean) =>
  6 * mapBytes({ colour: square(near), relief: square(near), land: LAND }, squeezed)
  + mapBytes({ colour: [world, world / 2], relief: [worldRelief, worldRelief / 2], land: [512, 256], cloud: [cloud, cloud / 2] }, squeezed)

it('keeps the seven maps of a place within what the plan allows them', () => {
  expect(seven(2048, 4096, 2048, 2048, true) / MB).toBeCloseTo(91, 0) // a laptop
  expect(seven(1024, 2048, 1024, 1024, false) / MB).toBeLessThan(71) // a phone, whose card cannot squeeze them
  expect(seven(1024, 2048, 1024, 1024, true) / MB).toBeLessThan(28)
})
