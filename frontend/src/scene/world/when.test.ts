import { describe, expect, it } from 'vitest'
import type { GameState, Holding, Player, Roll } from '../../net/protocol'
import { card, holding, player, race, stamps, state } from '../../ui/logic/testState'
import { PLACES } from '../places'
import { rollMs } from '../timing'
import game from './game.json'
import { APART, type Around, begun, callHome, hasPassed, isAtLeisure, journalFor, type Journal, lastLook, latestAt, mayBeginItself, type Moment, momentOf, MOST, seen, turnLeft } from './when'

const NOW = 1_000_000
const [hotel, other] = PLACES.filter(({ category }) => category === 'hotel')
const stake = (id: string, placeId = hotel.id) => holding({ id, kind: 'hotel', class: 'hotel', placeId })
const stay = (place = hotel) => ({ place, nightly: 1, nights: 1, cost: 1, longest: 6, months: [], spent: 0, brought: 0 })
const bea = (patch: Partial<Player> = {}) => player({ id: 'bea', name: 'Bea', ...patch })
const bot = bea({ bot: true })
const table = (players: Player[], patch: Partial<GameState> = {}) => state(players, { race: race({ round: 5 }), turnId: 'bea', phase: 'roll', waiting: [], turnNo: 9, ...patch })
const quiet: Around = { busy: false, reading: false, absent: false }
const none: Journal = { code: 'ABCD', round: 0, flown: [], been: [] }
/** One that began by itself and got there. */
const flew = (journal: Journal, place: string, round: number) => seen(begun(journal, place, round), place, round)

describe('the moments worth a journey', () => {
  const from = (was: Partial<Player>, is: Partial<Player>) => momentOf(table([player(was)]), table([player(is)]), 'me')

  it('are a dream or a stake that was bought, a move into a hotel, and the first time out', () => {
    expect(from({}, { dreamTurn: 9 })).toEqual({ kind: 'dream', place: 'starbonne', round: 5 })
    expect(from({ holdings: [stake('a')] }, { holdings: [stake('a'), stake('b', other.id)] })).toEqual({ kind: 'stake', place: other.id, round: 5 })
    expect(from({}, { residency: stay(), stamps: [{ name: hotel.name, placeId: hotel.id }] })).toMatchObject({ kind: 'stay', place: hotel.id })
    expect(from({}, { stamps: [{ name: hotel.name, placeId: hotel.id }] })).toMatchObject({ kind: 'outing', place: hotel.id })
  })
  it('are not a flat, a second time out, a stamp from no place, or another month in the same hotel', () => {
    expect(from({}, { holdings: [holding()] })).toBeNull()
    expect(from({ stamps: stamps(1) }, { stamps: [...stamps(1), { name: hotel.name, placeId: hotel.id }] })).toBeNull()
    expect(from({}, { stamps: stamps(1) })).toBeNull()
    expect(from({ residency: stay() }, { residency: { ...stay(), spent: 9 } })).toBeNull()
  })
  it('are never what a page finds when it arrives, or what another game left', () => {
    const now = table([player({ dreamTurn: 9 })])
    expect(momentOf(null, now, 'me')).toBeNull()
    expect(momentOf(table([player()], { code: 'WXYZ' }), now, 'me')).toBeNull()
    expect(momentOf(table([player()], { phase: 'lobby' }), now, 'me')).toBeNull()
    expect(momentOf(table([player()], { turnNo: 200 }), now, 'me')).toBeNull()
    expect(momentOf(table([player()]), now, null)).toBeNull()
  })
  it('give way to newer ones only at places that can be visited', () => {
    const [first, newer]: Moment[] = [{ kind: 'stay', place: 'a', round: 5 }, { kind: 'stay', place: 'b', round: 6 }]
    expect(latestAt([first, newer], [{ id: 'a' }], 6)).toBe(first)
    expect(latestAt([first, newer], [{ id: 'a' }, { id: 'b' }], 6)).toBe(newer)
    expect(latestAt([first, newer], [{ id: 'a' }], 7)).toBeNull()
  })
  it('pass after the next round', () => {
    const moment: Moment = { kind: 'stay', place: hotel.id, round: 5 }
    expect([5, 6, 7].map(round => hasPassed(moment, round))).toEqual([false, false, true])
  })
})

it('offers the same whatever another player has, does or hides', () => {
  /** Everything there may be about somebody else, all at once. */
  const secrets: Partial<Player> = {
    dreamTurn: 9, holdings: [stake('x'), holding()], residency: stay(other), stamps: stamps(6), ring: 'outer', cash: 9e6, home: 4e6, skipTurns: 2, hobbyNews: 'x',
    partner: { name: 'Al', job: 'x', status: 'married', since: 1, clues: ['x'], wedding: 1, truths: ['x'] }, fame: { reputation: 3, style: 'recluse', name: 'x', about: 'x', why: 'x', since: 1, past: [] },
    pension: { rate: 5, pot: 1, own: 1, employer: 1, years: 1, growth: 1 }, owing: 5000, reserved: 9000, missed: { turns: 2, offers: ['x'], before: 1, after: 2 }, piece: 'yacht', profession: 'Spy',
  }
  for (const mine of [{}, { dreamTurn: 9 }, { residency: stay() }, { stamps: [{ name: hotel.name, placeId: hotel.id }] }] as Partial<Player>[]) {
    const seen = (theirs: Partial<Player>) => {
      const [before, now] = [table([player(), bea()]), table([player(mine), bea(theirs)])]
      return {
        moment: momentOf(before, now, 'me'), leisure: isAtLeisure(now, 'me', quiet), call: callHome(now, 'me', NOW, null), last: lastLook({ ...now, phase: 'over' }, 'me'),
      }
    }
    expect(seen(secrets)).toEqual(seen({}))
  }
})

describe('how many begin by themselves', () => {
  const at = (place: string, round: number): Moment => ({ kind: 'stay', place, round })

  it('is five in a game, four rounds apart, and one to each place', () => {
    let journal = none
    const rounds: number[] = []
    for (let round = 1; round <= 60; round++) {
      if (!mayBeginItself(at(`place-${round}`, round), journal, round)) continue
      rounds.push(round)
      journal = flew(journal, `place-${round}`, round)
    }
    expect(rounds).toEqual([1, 5, 9, 13, 17])
    expect([MOST, APART]).toEqual([5, 4])
    expect(mayBeginItself(at('a', 20), flew(none, 'a', 2), 20)).toBe(false)
  })
  it('does not count one that was asked for, but does not go there again', () => {
    const journal = seen(none, 'a', 5)
    expect(mayBeginItself(at('a', 5), journal, 5)).toBe(false)
    expect(mayBeginItself(at('b', 5), journal, 5)).toBe(true)
  })
  it('counts one that was cut short, whose place has still not been seen', () => {
    const journal = begun(none, 'a', 5)
    expect(mayBeginItself(at('b', 8), journal, 8)).toBe(false)
    expect(mayBeginItself(at('a', 9), journal, 9)).toBe(true)
  })
  it('knows a rematch by its rounds, even when nothing had begun by itself before it', () => {
    expect(journalFor(seen(none, 'a', 5), table([player()], { race: race({ round: 1 }) })).been).toEqual([])
  })
  it('begins again with another game, or a rematch in the same room, and not with a reload', () => {
    const kept = flew(none, 'a', 5)
    expect(journalFor(kept, table([player()]))).toBe(kept)
    for (const patch of [{ code: 'WXYZ' }, { phase: 'lobby' as const }, { race: race({ round: 1 }) }]) expect(journalFor(kept, table([player()], patch)).flown).toEqual([])
  })
})

describe('being called home', () => {
  const call = (patch: Partial<GameState>, others = [bea()], left: number | null = null) => callHome(table([player(), ...others], patch), 'me', NOW, left)

  it('is for a question or a vote that others wait on', () => {
    expect(call({ phase: 'card', card: card({}), waiting: ['me'] })).toBe('asked')
    expect(call({ call: { byId: 'bea', yes: [], waiting: ['me'] } })).toBe('asked')
    expect(call({ pause: { byId: 'bea', agreed: ['bea'], on: false, until: 0 } })).toBe('asked')
    expect(call({ phase: 'over', result: { winnerIds: [], scores: [], decided: 'kept', loose: [], epilogues: [], places: [], carryOn: { byId: 'bea', yes: ['bea'], waiting: ['me'] } } })).toBe('asked')
  })
  it('is for a turn that has come while another person waits', () => {
    expect(call({ turnId: 'me' })).toBe('turn')
    expect(call({ turnId: 'me', phase: 'card', card: card({}), waiting: ['me'] })).toBe('turn')
  })
  it('is not for a turn that only bots wait for, or that they set off on', () => {
    expect(call({ turnId: 'me' }, [bot])).toBeNull()
    expect(call({ turnId: 'me' }, [bea({ connected: false })])).toBeNull()
    expect(turnLeft(table([player(), bea()], { turnId: 'me' }), 'me')).toBe(9)
    expect(call({ turnId: 'me' }, [bea()], 9)).toBeNull()
  })
  it('is for a clock of theirs with less than half a minute left, whoever waits', () => {
    expect(call({ turnId: 'me', deadline: NOW + 29_000 }, [bot])).toBe('clock')
    expect(call({ turnId: 'me', deadline: NOW + 31_000 }, [bot])).toBeNull()
    expect(call({ deadline: NOW + 1000 })).toBeNull()
  })
  it('is for nothing else', () => {
    expect(call({})).toBeNull()
    expect(call({ phase: 'card', card: card({}), waiting: ['bea'], call: { byId: 'me', yes: ['me'], waiting: ['bea'] } })).toBeNull()
    expect(callHome(null, 'me', NOW, null)).toBeNull()
  })
})

it('begins nothing by itself while anything is asked, moving, open or out of sight', () => {
  const me = [player(), bea()]
  expect(isAtLeisure(table(me), 'me', quiet)).toBe(true)
  for (const patch of [{ turnId: 'me' }, { phase: 'over' as const }, { pause: { byId: 'me', agreed: ['me'], on: true, until: 0 } }, { call: { byId: 'bea', yes: [], waiting: ['me'] } }]) expect(isAtLeisure(table(me, patch), 'me', quiet)).toBe(false)
  for (const key of ['busy', 'reading', 'absent'] as const) expect(isAtLeisure(table(me), 'me', { ...quiet, [key]: true })).toBe(false)
})

it('shows a dream once more after the last result, to whoever has one and has seen the end', () => {
  const over = table([player({ dreamTurn: 9 }), bea()], { phase: 'over' })
  const result = { winnerIds: [], scores: [], decided: 'kept' as const, loose: [], epilogues: [], places: [], watching: ['me'] }
  expect(lastLook(over, 'me')).toBe('starbonne')
  expect(lastLook(over, 'bea')).toBeNull()
  expect(lastLook({ ...over, result }, 'me')).toBeNull()
  expect(lastLook({ ...over, phase: 'roll' }, 'me')).toBeNull()
})

describe('a whole game of 53 rounds between four bots', () => {
  interface Seen { id: string; dreamId: string; dreamTurn?: number; stay?: string; hotels?: string[]; stamp?: string }
  interface Line { phase: string; turnId: string; turnNo: number; round: number; waiting: string[]; roll?: Roll; players?: Seen[] }
  const lines = game as unknown as Line[]
  const placeOf = (id: string) => PLACES.find(place => place.id === id)!

  /** How long the server waits after each state before the bot moves: it thinks, or reads once the piece has arrived. */
  const waits = (line: Line, before?: Line) => (line.roll && line.roll.seq !== before?.roll?.seq ? rollMs(line.roll) : 0) + (line.phase === 'card' ? 1800 : 600)
  const STEP_MS = 500
  const [LEAST_QUIET_MS, JOURNEY_MS, HURRY_MS] = [1000, 23_000, 1500]

  /** The recorded game as one of them would have lived it in the page, with everybody as people or as bots. */
  function live(myId: string, bots: boolean) {
    let players: Player[] = []
    let [before, moment, journal]: [GameState | null, Moment | null, Journal | null] = [null, null, null]
    let [now, away, quietFor, left]: [number, number | null, number, number | null] = [0, null, 0, null]
    const journeys: { round: number; place: string }[] = []
    const lateMs: number[] = []
    const shown: string[] = []
    let myTurnSince: number | null = null
    lines.forEach((line, i) => {
      players = line.players?.map(({ id, dreamId, dreamTurn, stay: at, hotels = [], stamp }) => player({
        id, bot: bots, dreamId: dreamId as Player['dreamId'], dreamTurn, stamps: stamp ? [{ name: stamp, placeId: stamp }] : [],
        ...(at && { residency: stay(placeOf(at)) }), holdings: hotels.flatMap((hotelId, k): Holding[] => (k % 2 ? [] : [stake(hotelId, hotels[k + 1])])),
      })) ?? players
      const { phase, turnId, turnNo, round, waiting } = line
      const table = state(players, { phase: phase as GameState['phase'], turnId, turnNo, waiting, race: race({ round }), lastRoll: line.roll ?? null })
      shown.push(`${turnNo} ${phase} ${turnId}`)
      moment = momentOf(before, table, myId) ?? moment
      journal = journalFor(journal, table)
      before = table
      const until = now + waits(line, lines[i - 1])
      const lands = now + (until - now - (phase === 'card' ? 1800 : 600))
      for (; now < until; now += STEP_MS) {
        const mine = turnLeft(table, myId) !== null
        if (mine) myTurnSince ??= now
        else myTurnSince = null
        if (away !== null) {
          if (callHome(table, myId, NOW, left) && away > now + HURRY_MS) away = now + HURRY_MS
          if (away <= now) away = null
          if (away !== null && mine && !bots) lateMs.push(now - myTurnSince!)
          continue
        }
        quietFor = isAtLeisure(table, myId, { ...quiet, busy: now < lands }) ? quietFor + STEP_MS : 0
        if (!moment || hasPassed(moment, round) || !mayBeginItself(moment, journal, round) || quietFor < LEAST_QUIET_MS) continue
        expect(turnLeft(table, myId)).toBeNull()
        left = null
        journeys.push({ round, place: moment.place })
        journal = flew(journal, moment.place, round)
        moment = null
        away = now + JOURNEY_MS
      }
    })
    return { begun: journeys, lateMs, shown }
  }

  it('is the length it is said to be, and there is something to go and see in it', () => {
    expect(lines.at(-1)!.round).toBe(53)
    expect(['p0', 'p1', 'p2', 'p3'].flatMap(id => live(id, true).begun).length).toBeGreaterThan(4)
  })
  it.each(['p0', 'p1', 'p2', 'p3'])('begins no more than it may for %s, and never keeps the table waiting', (id) => {
    for (const bots of [true, false]) {
      const { begun, lateMs, shown } = live(id, bots)
      expect(begun.length).toBeLessThanOrEqual(MOST)
      expect(new Set(begun.map(({ place }) => place)).size).toBe(begun.length)
      begun.slice(1).forEach(({ round }, i) => expect(round - begun[i].round).toBeGreaterThanOrEqual(APART))
      expect(Math.max(0, ...lateMs)).toBeLessThanOrEqual(HURRY_MS)
      expect(shown).toEqual(lines.map(({ turnNo, phase, turnId }) => `${turnNo} ${phase} ${turnId}`))
    }
  })
})
