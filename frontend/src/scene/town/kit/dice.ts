/** Repeatable random numbers. The same seed gives the same ones in every browser, as they are made of whole numbers of 32 bits. */
export interface Dice {
  /** From 0 up to 1. */
  (): number
  between(low: number, high: number): number
  pick<T>(list: readonly T[]): T
  chance(share: number): boolean
  shuffle<T>(list: readonly T[]): T[]
  /** Dice of its own for one thing, so that how many it throws changes nothing for the next. */
  apart(): Dice
}

export function dice(seed: number): Dice {
  let state = Math.imul(seed | 0, 0x9e3779b1) >>> 0 || 1
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return Object.assign(next, {
    between: (low: number, high: number) => low + (high - low) * next(),
    pick: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)],
    chance: (share: number) => next() < share,
    shuffle: <T,>(list: readonly T[]) => {
      const mixed = [...list]
      for (let i = mixed.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[mixed[i], mixed[j]] = [mixed[j], mixed[i]]
      }
      return mixed
    },
    apart: () => dice(Math.floor(next() * 4294967296)),
  })
}
