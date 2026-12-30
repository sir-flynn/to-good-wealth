import { expect, it } from 'vitest'
import lives from '../../../../backend/internal/game/content/dream_life.json'
import dreams from '../../../../backend/internal/game/content/dreams.json'
import { DREAM_FIGURES } from './dreams'

const figures: Record<string, string> = DREAM_FIGURES
const NTH = ['', '1st', '2nd', '3rd', '4th', '5th', '6th']

it('has the figures of every dream', () => {
  expect(Object.keys(figures).sort()).toEqual(dreams.map(({ id }) => id).sort())
})

it('quotes the shares, the odds and the days that the server goes by', () => {
  for (const { id, effects } of lives as { id: string; effects: { percent?: number; chance?: number; on?: number[]; points?: number; else?: { percent?: number } }[] }[]) {
    for (const { percent, chance, on = [], else: otherwise } of effects) {
      const shares = [percent, otherwise?.percent].filter((n) => n !== undefined)
      for (const share of shares) expect(figures[id], id).toContain(`${Math.abs(share)}%`)
      if (chance) expect(figures[id], id).toContain(chance === 50 ? 'an even chance' : `${chance}% chance`)
      for (const day of on.filter((n) => n > 0)) expect(figures[id], id).toContain(NTH[day])
    }
  }
})
