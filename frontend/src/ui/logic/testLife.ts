import type { CasinoCard, Gift, Ground, Mending, Suit } from '../../net/protocol'

/** Small builders for what The Good Life brings, for tests and for looking at its screens. "me" is this player, and "bea" the other one. */
export const ground = (patch: Partial<Ground> = {}): Ground => ({
  id: 'w1', kind: 'works', byId: 'bea', what: 'Bea did the work next door on the cheap, and your guests got the dust.', harm: 50_000, left: 3,
  seen: 'The scaffolding was up for a month, and across the sign.', fee: 12_500, win: 162_500, lose: 12_500, ...patch,
})

export const suit = (patch: Partial<Suit> = {}): Suit => ({
  id: 'w1', kind: 'works', fromId: 'bea', toId: 'me', what: 'You did the work next door on the cheap.', harm: 50_000, fee: 12_500,
  seen: 'The scaffolding was up for a month, and across the sign.', settle: 75_000, sorry: 50_000, costs: 12_500, lose: 162_500, phase: 'served', ...patch,
})

/** Heard, and won by whoever sued. */
export const heard: NonNullable<Suit['outcome']> = {
  result: 'won', chance: 65, paid: 162_500, line: 'The judge asks for the radio to be turned off.',
  facts: [
    { keptBy: 'everybody', text: 'The scaffolding was up for a month, and across the sign.', helps: 'from' },
    { keptBy: 'from', text: 'Eleven guests asked for their money back, in writing.', helps: 'from' },
    { keptBy: 'to', text: 'A letter gave warning in March. The reply says thank you.', helps: 'to' },
  ],
  changes: [{ playerId: 'bea', change: 2 }, { playerId: 'me', change: -3 }],
}

export const gift = (patch: Partial<Gift> = {}): Gift => ({ id: 'p1', fromId: 'bea', kind: 'garden', note: 'We saw this and thought of your garden.', ornament: 'swan', ...patch })

export const casino = (patch: Partial<CasinoCard> = {}): CasinoCard => ({
  bets: [{ kind: 'even', in: 18, pays: 1 }, { kind: 'dozen', in: 12, pays: 2 }, { kind: 'number', in: 1, pays: 35 }],
  stakes: [10_000, 40_000, 80_000], spins: 4, table: 0, net: 0, most: 1_000_000, ...patch,
})

export const mending: Mending = { answers: ['Mend the roof', 'Paint the ceiling', 'Leave it'], costs: [80_000, 40_000, 0] }
