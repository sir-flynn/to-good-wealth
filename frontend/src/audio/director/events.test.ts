import { describe, expect, it } from 'vitest'
import type { Craze, GameState, Roll } from '../../net/protocol'
import { race } from '../../ui/logic/testState'
import type { Change } from './cue'
import { momentOf } from './events'
import { card, change, game, player } from './fixtures'

const heard = (c: Change) => momentOf(c).cues.map((cue) => cue.id)
const roll = (patch: Partial<Roll>): Roll => ({ seq: 9, playerId: 'me', dice: [4], ring: 'inner', from: 0, to: 4, ...patch })
const rolled = (r: Roll, patch: Partial<Change> = {}) => {
  const mover = player(r.playerId, { ring: r.ring, pos: r.to })
  return change(game(), game({ phase: 'card', lastRoll: r, players: [mover, player(r.playerId === 'me' ? 'bea' : 'me', { pos: 20 })] }), patch)
}

describe('momentOf', () => {
  it('is silent when nothing has happened', () => expect(heard(change(game(), game()))).toEqual([]))

  it('hears people and bots arrive in the lobby', () => {
    const before = game({ phase: 'lobby', players: [player('me')] })
    expect(heard(change(before, game({ phase: 'lobby', players: [player('me'), player('bea')] })))).toEqual(['lobby-join'])
    expect(heard(change(before, game({ phase: 'lobby', players: [player('me'), player('b', { bot: true })] })))).toEqual(['lobby-bot'])
    expect(heard(change(before, game({ phase: 'lobby', players: [player('me', { dreamId: 'aqualot' })] })))).toEqual(['lobby-dream'])
  })

  it('hears the event that touches everybody make the news, arrive and end, once each', () => {
    const at = (phase?: 'coming' | 'on' | 'over') => game({ world: phase && { id: 'sea', title: '', body: '', phase, left: 2, dreamOff: 0, lines: [] } })
    expect(heard(change(at(), at('coming')))).toEqual(['ui-notify'])
    expect(heard(change(at('coming'), at('coming')))).toEqual([])
    expect(heard(change(at('coming'), at('on')))).toEqual(['setback-storm'])
    expect(heard(change(at('on'), at('over')))).toEqual(['ui-notify'])
  })

  it('hears the last lap called, the last round, the flag walking and a comeback, once each', () => {
    const lap = (left?: number) => game({ closing: left ? { left, total: 2 } : null })
    expect(heard(change(lap(), lap(2)))).toEqual(['board-ring-change', 'win-cheers'])
    expect(heard(change(lap(2), lap(1)))).toEqual(['board-ring-change'])
    expect(heard(change(lap(1), lap(1)))).toEqual([])
    const flag = (at: number) => game({ race: race({ flag: at }) })
    expect(heard(change(flag(75), flag(70)))).toEqual(['ui-notify'])
    const loss = (back: boolean) => game({ players: [player('me'), player('bea', { comebacks: [{ kind: 'business', points: 5, back }] })] })
    expect(heard(change(loss(false), loss(true)))).toEqual(['win-applause'])
  })

  it('opens the game with one phrase', () => expect(heard(change(game({ phase: 'lobby' }), game()))).toEqual(['sting-start']))

  it('rolls, drives over timber, and stops', () => {
    const { cues, arriveAt } = momentOf(rolled(roll({})))
    const ids = cues.map((cue) => cue.id)
    expect(ids.filter((id) => id.startsWith('car-step'))).toEqual(['car-step', 'car-step-timber', 'car-step', 'car-step'])
    expect(ids).toEqual(expect.arrayContaining(['dice-roll-one', 'car-start', 'car-stop']))
    const steps = cues.filter((cue) => cue.id.startsWith('car-step')).map((cue) => cue.at)
    expect([...steps].sort((a, b) => a - b)).toEqual(steps)
    expect(steps[0]).toBeGreaterThan(1150)
    expect(steps[3]).toBeLessThan(arriveAt)
  })

  it('has no engine for pieces without one', () => {
    for (const motion of ['glide', 'fly', 'hop'] as const) {
      expect(heard(rolled(roll({}), { motionOf: () => motion }))).not.toContain('car-start')
    }
  })

  it('does not travel with reduced motion', () => {
    const { cues, arriveAt } = momentOf(rolled(roll({}), { calm: true }))
    expect(arriveAt).toBe(0)
    expect(cues.map((cue) => cue.id)).toEqual(['dice-roll-one', 'board-glow'])
  })

  it('marks doubles, paydays passed and overtaking', () => {
    const passing = rolled(roll({ dice: [3, 3], from: 18, to: 0 }))
    expect(heard(passing)).toEqual(expect.arrayContaining(['dice-roll-two', 'dice-double', 'payday', 'car-pass']))
    expect(heard(rolled(roll({ playerId: 'bea', from: 22, to: 2 })))).not.toContain('payday')
  })

  it('announces a bill after the piece arrives, by its subject', () => {
    const c = rolled(roll({ from: 3, to: 7 }))
    c.after.card = card({ title: 'Failed its MOT', cost: 540 })
    c.after.players[0].cash = 4460
    const { cues, arriveAt } = momentOf(c)
    expect(cues.find((cue) => cue.id === 'bill-car')!.at).toBeGreaterThan(arriveAt)
    expect(cues.map((cue) => cue.id)).toContain('money-out')
  })

  it('is heard as it is seen: a card after the one before it, a stamp as it lands, and money as the figure changes', () => {
    const when = (c: Change, id: string) => momentOf(c).cues.find((cue) => cue.id === id)?.at
    const dinner = card({ id: 'dinner', kind: 'splurge', cost: 400 })
    const next = change(game({ phase: 'choose' }), game({ phase: 'card', card: dinner }))
    expect([when(next, 'card-in'), when({ ...next, calm: true }, 'card-in')]).toEqual([140, 0])
    expect(when(change(game(), game({ phase: 'card', card: dinner })), 'card-in')).toBe(0)
    const went = change(game({ phase: 'card', card: dinner }), game({ phase: 'card', card: { ...dinner, taken: true }, players: [player('me', { cash: 1, stamps: [{ name: 'a' }] }), player('bea')] }))
    expect([when(went, 'stamp'), when(went, 'money-out')]).toEqual([340, 260])
    expect([when({ ...went, calm: true }, 'stamp'), when({ ...went, calm: true }, 'money-out')]).toEqual([0, 0])
  })

  it('tells small deals from big ones', () => {
    const before = game({ phase: 'choose' })
    expect(heard(change(before, game({ phase: 'card', card: card({ kind: 'property', cost: 3500 }) })))).toContain('choose-small')
    expect(heard(change(before, game({ phase: 'card', card: card({ kind: 'property', cost: 9000 }) })))).toContain('choose-big')
  })

  it('hears my deals and money but not other players\'', () => {
    const deal = card({ kind: 'property', cost: 2500, cashflow: 230 })
    const flat = { id: 'h', kind: 'property' as const, class: 'flat', name: '', price: 1, mortgage: 0, cashflow: 230, qty: 1 }
    const before = game({ phase: 'card', card: deal })
    const mine = heard(change(before, game({ phase: 'card', card: deal, players: [player('me', { cash: 2500, holdings: [flat] }), player('bea')] })))
    expect(mine).toEqual(['buy-property', 'sting-deal'])
    const hers = heard(change(before, game({ phase: 'card', card: deal, players: [player('me'), player('bea', { cash: 1, holdings: [flat] })] })))
    expect(hers).toEqual([])
  })

  it('hears a loss, and no money coming in, when a company goes bust or a business closes', () => {
    const owning = (kind: 'shares' | 'business') => game({ turnId: 'bea', players: [player('me', { holdings: [{ id: 'h', kind, class: 'c', name: '', price: 9, mortgage: 0, cashflow: 0, qty: 5 }] }), player('bea')] })
    const ended = (kind: 'bust' | 'buyout', price: number) =>
      [{ id: 'e', name: '', kind, title: '', body: '', price, turn: 1, stakes: [{ playerId: 'me', kept: 5, paid: 45, sold: 0, takings: 0 }] }]
    expect(heard(change(owning('shares'), game({ turnId: 'bea', endings: ended('bust', 0) })))).toEqual(['money-out'])
    expect(heard(change(owning('shares'), game({ turnId: 'bea', endings: ended('buyout', 12), players: [player('me', { cash: 5060 }), player('bea')] })))).toEqual(['sell-shares', 'money-in-small'])
    const closed = heard(change(owning('business'), game({ phase: 'card', card: card({ kind: 'company', effect: 'close', taken: true }) })))
    expect(closed).toContain('money-out')
    expect(closed).not.toContain('money-in-small')
  })

  it('separates borrowing, repaying and a fresh start', () => {
    const bank = (balance: number) => ({ id: 'bank', name: '', balance, payment: 1 })
    const at = (patch: object, more = {}) => game({ players: [player('me', patch), player('bea')], ...more })
    expect(heard(change(at({}), at({ cash: 6000, loans: [bank(1000)] })))).toEqual(['loan-borrow'])
    expect(heard(change(at({ loans: [bank(2000)] }), at({ cash: 4000, loans: [bank(1000)] })))).toEqual(['loan-repay'])
    expect(heard(change(at({ loans: [bank(2000)] }), at({ cash: 900, skipTurns: 2 })))).toEqual(['fresh-start', 'sting-fresh-start'])
  })

  it('stamps the passport after the visit, and notices staying in', () => {
    const place = { id: 'x', name: '5 The Piazza', category: 'club' as const, lat: 0, lng: 0 }
    const out = card({ kind: 'splurge', place, cost: 100 })
    const before = game({ phase: 'card', card: out, waiting: ['me'] })
    const went = game({ phase: 'card', card: { ...out, taken: true }, waiting: ['me'], players: [player('me', { cash: 4900, stamps: [{ name: 'x' }] }), player('bea')] })
    expect(heard(change(before, went))).toEqual(expect.arrayContaining(['car-door', 'visit-secret', 'stamp', 'sting-stamp']))
    expect(heard(change(went, game({ turnId: 'bea', turnNo: 2 })))).not.toContain('stay-in')
    expect(heard(change(before, game({ turnId: 'bea', turnNo: 2 })))).toContain('stay-in')
  })

  it('keeps one musical phrase, the most important', () => {
    const escaped = game({ turnNo: 2, players: [player('me', { ring: 'outer', cash: 300_000 }), player('bea')] })
    const ids = heard(change(game({ turnId: 'bea' }), escaped))
    expect(ids).toContain('board-ring-change')
    expect(ids.filter((id) => id.startsWith('sting-'))).toEqual(['sting-escape'])
  })

  it('rings once when a turn begins, and not again while it lasts', () => {
    const mine = game({ turnNo: 2 })
    expect(heard(change(game({ turnId: 'bea' }), mine))).toEqual(['sting-turn'])
    expect(heard(change(mine, { ...mine, players: [player('me', { cash: 9000 }), player('bea')] }))).not.toContain('sting-turn')
  })

  it('nudges a holder when somebody else\'s card needs an answer', () => {
    const before = game({ turnId: 'bea' })
    expect(heard(change(before, game({ turnId: 'bea', phase: 'card', card: card({ kind: 'market' }), waiting: ['bea', 'me'] })))).toEqual(
      expect.arrayContaining(['market-offer', 'ui-notify']))
  })

  it('follows fifteen minutes of fame', () => {
    const at = (craze: Partial<Craze> | null, more: Partial<GameState> = {}) =>
      game({ players: [player('me', craze ? { craze: { name: '', caption: '', minutes: 15, left: 3, past: [], ...craze } } : {}), player('bea')], ...more })
    const legacy = { name: '', line: '', by: 'me', byId: 'me', colour: '', turn: 1, worth: 0, saved: 0 }
    expect(heard(change(at(null), at({})))).toEqual(['ui-notify', 'win-applause'])
    expect(heard(change(at({}), at({ minutes: 30, left: 2 })))).toEqual(['boost'])
    expect(heard(change(at({}), at({ left: 2 })))).toEqual([])
    expect(heard(change(at({}), at({ spoiled: true })))).toEqual(['sting-setback'])
    expect(heard(change(at({}), at({ spoiled: true }), { myId: 'bea' }))).toEqual([])
    for (const myId of ['me', 'bea']) {
      expect(heard(change(at({ minutes: 120 }), at({ minutes: 120, ended: 'given' }, { legacy }), { myId }))).toEqual(['sting-giving', 'win-cheers'])
    }
  })

  it('ends for the winner and for everyone else', () => {
    const end = game({ phase: 'over', winnerId: 'me' })
    expect(heard(change(game(), end))).toContain('sting-win')
    expect(heard(change(game(), end, { myId: 'bea' }))).toContain('sting-other-wins')
    expect(heard(change(end, { ...end }))).toEqual([])
    const finale = { ...end, result: { winnerIds: ['me'], scores: [], decided: 'dream' as const, loose: [], epilogues: [], watching: ['me', 'bea'] } }
    expect(heard(change(game(), finale))).toEqual([]) // or it would give the finale away
    expect(heard(change(finale, { ...finale, result: { ...finale.result, watching: ['bea'] } }))).toContain('sting-win')
    expect(heard(change(game({ encore: { rounds: 3 } }), end))).toEqual([]) // it has been won already
  })
})
