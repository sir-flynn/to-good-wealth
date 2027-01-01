import type { GameState, Player } from '../../src/net/protocol'
import { card, holding, player, race, score, stamps, state } from '../../src/ui/logic/testState'

/** The six at the table of the drawings, at two moments of their game. The player is called "me". */
const estate = { id: 'equestrian-estate' as const, name: 'Equestrian estate', location: '', blurb: '', value: 8_000_000, price: 6_000_000, stamps: 11, lat: 0, lng: 0 }
const COMPANIES = [{ id: 'JAM', name: 'Municipal Jam', about: '', price: 21, reports: [15, 16, 15, 18, 21].map((price) => ({ title: '', body: '', price, sales: 0, runway: 7, bosses: 0 as const })) }]
const grind = { ring: 'inner' as const, finances: { passive: 230, income: 8630, expenses: 6173, cashflow: 2457 } }
const good = { ring: 'outer' as const, finances: { passive: 670_000, income: 670_000, expenses: 0, cashflow: 670_000 }, outerIncome: 670_000, dreamId: 'equestrian-estate' as const }
const fame = (reputation: number) => ({ reputation, style: 'builder' as const, name: '', about: '', why: '', since: 1, past: [] })

const others = (): Player[] => [
  player({ id: 'rafe', name: 'Rafe', colour: '#D9B36C', ...good, stamps: stamps(6), pos: 18 }),
  player({ id: 'bart', name: 'Bartholomew', colour: '#9DB8AE', bot: true, ...grind, pos: 4 }),
  player({ id: 'clem', name: 'Clementine', colour: '#B79AE0', ...good, stamps: stamps(2), pos: 11 }),
  player({ id: 'marl', name: 'Marlowe', colour: '#E58E9A', ...grind, pos: 15 }),
  player({ id: 'otti', name: 'Ottilie', colour: '#7FA3C7', bot: true, ...good, stamps: stamps(2), pos: 5 }),
]
const POINTS = { rafe: 60, clem: 15, otti: 15, bart: 0, marl: 0 }

function table(me: Player, points: number, patch: Partial<GameState>): GameState {
  const players = [me, ...others()]
  const scores = players.map(({ id, name }) => score(id, name, { total: id === 'me' ? points : POINTS[id as keyof typeof POINTS] })).sort((a, b) => b.total - a.total)
  return state(players, { dreams: [estate], companies: COMPANIES, race: race({ planted: 80 }), scores, phase: 'roll', turnNo: 200, ...patch })
}

/** In The Good Life, with money and no dream yet. */
export const goodLife = (patch: Partial<Player> = {}, more: Partial<GameState> = {}) =>
  table(player({ name: 'Maximilian', ...good, cash: 640_000, stamps: stamps(5), fame: fame(58), holdings: [holding({ id: 's', kind: 'shares', class: 'JAM', name: 'Municipal Jam', price: 15, mortgage: 0, cashflow: 0, qty: 1200 })], ...patch }), 25, more)

/** In The Grind, one evening. */
export const evening = (patch: Partial<Player> = {}, more: Partial<GameState> = {}) =>
  table(player({ name: 'Maximilian', ...grind, dreamId: 'equestrian-estate', cash: 10_741, holdings: [holding({ id: 's', kind: 'shares', class: 'CRMP', name: 'Crumpet Logic', price: 12, mortgage: 0, cashflow: 0, qty: 230 })], ...patch }), 0, more)

export const cafe = card({ kind: 'business', class: 'cafe', title: 'Concept cafe', body: 'The owner’s flights are booked. The passport is on the counter. It serves only toast, and only on slates.', price: 120_000, mortgage: 98_000, cost: 22_000, cashflow: -250, worth: 65_000 })
