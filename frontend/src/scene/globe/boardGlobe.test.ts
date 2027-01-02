import { Group, Mesh } from 'three'
import { expect, it } from 'vitest'
import { BoardGlobe } from './boardGlobe'

const parts = () => ({ turning: new Group(), ball: new Mesh(), stand: new Group(), covers: [], fit() {} })

it('cannot be held until the finer globe stands on the board', () => {
  const globe = new BoardGlobe()
  expect(globe.hold()).toBeNull()
  globe.parts = parts()
  expect(globe.hold()).not.toBeNull()
  expect(globe.held).toBe(true)
})

it('is held by one at a time, and is given back as it was found', () => {
  const globe = new BoardGlobe()
  globe.parts = parts()
  const release = globe.hold()!
  expect(globe.hold()).toBeNull()
  globe.marks = 0
  globe.parts.ball.visible = false
  globe.parts.stand.rotation.y = 0.3
  release()
  expect([globe.held, globe.marks, globe.parts.ball.visible, globe.parts.stand.rotation.y]).toEqual([false, 1, true, 0])

  const again = globe.hold()!
  release() // the first cannot take it from the second
  expect(globe.held).toBe(true)
  again()
  expect(globe.held).toBe(false)
})

it('is taken from whoever holds it when it goes', () => {
  const globe = new BoardGlobe()
  globe.parts = parts()
  const release = globe.hold()!
  globe.withdraw()
  expect([globe.held, globe.parts]).toEqual([false, null])
  release()
  expect(globe.held).toBe(false)
})
