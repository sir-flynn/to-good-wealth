import { expect, it } from 'vitest'
import { thinned } from './thin'

const detail = { movingTrees: 0.4, detailWithin: 650 }

it('draws the trees by the building whole from near by, and plainer from the air', () => {
  const trees = { afar: { shape: 'plain', beyond: 650 } }
  expect(thinned(trees, 640, 0, detail)).toEqual({ plain: false, share: 1 })
  expect(thinned(trees, 660, 1, detail)).toEqual({ plain: true, share: 1 })
})

it('thins only the far woods while the camera moves, and fills them again little by little', () => {
  expect([0, 0.5, 1].map((calm) => thinned({ spare: 'wood' }, 100, calm, detail).share)).toEqual([0.4, 0.7, 1])
})

it('leaves out people, cars and flowers from afar alone', () => {
  expect(thinned({ spare: 'detail' }, 700, 1, detail).share).toBe(0)
  expect(thinned({ spare: 'detail' }, 600, 0, detail).share).toBe(1)
})

it('never leaves out anything that is not on the list, from however far', () => {
  expect(thinned({}, 5000, 0, detail)).toEqual({ plain: false, share: 1 })
})
