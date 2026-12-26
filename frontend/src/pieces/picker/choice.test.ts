import { describe, expect, it } from 'vitest'
import { COLOURS } from '../../net/protocol'
import { surprise } from './choice'

describe('surprise', () => {
  const current = { piece: 'horse', colour: COLOURS[0] } as const

  it('always changes the piece and never takes another player\'s colour', () => {
    const taken = COLOURS.slice(2)
    for (let i = 0; i < 200; i++) {
      const next = surprise(current, taken)
      expect(next.piece).not.toBe('horse')
      expect(taken).not.toContain(next.colour)
    }
  })

  it('keeps the current colour when none is free', () => {
    expect(surprise(current, COLOURS).colour).toBe(COLOURS[0])
  })
})
