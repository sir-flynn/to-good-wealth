import { afterEach, describe, expect, it, vi } from 'vitest'
import { COLOURS } from '../../net/protocol'
import { recall, remember, surprise } from './choice'

describe('the last choice', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is only what the player changed, not what they were dealt', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
    const [usual, dealt, other] = COLOURS
    remember({ piece: 'jet', colour: usual }, { piece: 'horse', colour: dealt })
    expect(recall()).toEqual({ piece: 'jet', colour: usual })
    remember({ piece: 'swan-pedalo', colour: dealt }, { piece: 'jet', colour: dealt }) // somebody else had the usual colour
    expect(recall()).toEqual({ piece: 'swan-pedalo', colour: usual })
    remember({ piece: 'piano', colour: other }, { piece: 'piano', colour: dealt })
    expect(recall()).toEqual({ piece: 'swan-pedalo', colour: other })
  })
})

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
