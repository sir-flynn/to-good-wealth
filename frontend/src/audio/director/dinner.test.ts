import { expect, it } from 'vitest'
import { dinnerCue, dinnerLayers } from './dinner'

it('has the wind on the way up, a dining room at the table, and the terrace again on the way home', () => {
  expect(dinnerLayers(null)).toBeNull()
  expect(dinnerLayers('making')).toBeNull()
  expect(dinnerLayers('up')).toHaveProperty('amb-wind-high')
  expect(dinnerLayers('up')).not.toHaveProperty('amb-restaurant')
  expect(dinnerLayers('table')).toHaveProperty('amb-restaurant')
  expect(dinnerLayers('after')).toEqual(dinnerLayers('table'))
  expect(dinnerLayers('home')).toBeNull()
})

it('is heard once as each stage begins', () => {
  expect(dinnerCue('making', 'up')?.id).toBe('camera-move')
  expect(dinnerCue('up', 'table')?.id).toBe('visit-restaurant')
  expect(dinnerCue('table', 'after')).toBeNull()
  expect(dinnerCue('after', 'home')?.id).toBe('camera-move')
  expect(dinnerCue('table', 'table')).toBeNull()
  expect(dinnerCue('home', null)).toBeNull()
})
