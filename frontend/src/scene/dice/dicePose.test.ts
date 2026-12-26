import { Quaternion, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { DIE_SIZE, dicePose, FACES, upwardFace } from './dicePose'

const position = new Vector3()
const turn = new Quaternion()

it('settles flat on the true value', () => {
  for (let seq = 1; seq <= 40; seq++) {
    for (let value = 1; value <= 6; value++) {
      dicePose(seq, seq % 3, 3, value, 1, position, turn)
      expect(upwardFace(turn)).toBe(value)
      expect(position.y).toBeCloseTo(DIE_SIZE / 2)
    }
  }
})

it('never sinks through the deck', () => {
  for (let i = 0; i <= 100; i++) {
    dicePose(5, 0, 2, 4, i / 100, position, turn)
    expect(position.y).toBeGreaterThanOrEqual(DIE_SIZE / 2 - 1e-6)
  }
})

it('has opposite faces that add up to seven', () => {
  for (const { value, normal } of FACES) {
    const opposite = FACES.find(f => f.normal.dot(normal) === -1)
    expect(value + (opposite?.value ?? 0)).toBe(7)
  }
})
