import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState } from '../../net/protocol'
import { card, game, player } from '../../audio/director/fixtures'
import { Director } from '../camera/director'
import type { TownNews } from './changes'
import { CardWatch, type Circumstances, isCalled, tripFor, Visits, type Wanted, WHY_NOT } from './visits'

const news = (more: Partial<TownNews> = {}): TownNews => ({
  playerId: 'me', changes: [{ what: 'bought', how: 'rises', block: 3, wait: 0, seconds: 3.2, beacon: true }], seconds: 3.2, rank: { was: 'hamlet', now: 'hamlet' },
  first: false, good: false, freshStart: false, owned: [], ...more,
})
const change = (what: TownNews['changes'][number]['what']) => ({ changes: [{ what, how: 'changes', block: 3, wait: 0, seconds: 1, beacon: false }] }) as Partial<TownNews>
const ROSE = { rank: { was: 'hamlet', now: 'town' } } as const
const FELL = { rank: { was: 'town', now: 'hamlet' } } as const

describe('which change is worth going to see', () => {
  const how = (more: Partial<TownNews>, wanted: Wanted = 'all') => tripFor(news(more), 'me', wanted)?.manner ?? null
  const bea = { playerId: 'bea' }

  it('goes to what is mine, for longer when it is a great thing', () => {
    expect([how({ first: true }), how(change('floated')), how({ ...change('done'), ...ROSE })]).toEqual(['full', 'full', 'full'])
    expect([how({}), how(change('grown')), how(change('done'))]).toEqual(['short', 'short', 'short'])
    expect([how(change('sold')), how(change('closed')), how(change('run-down')), how(change('works')), how(change('mended')), how(change('harmed'))]).toEqual([null, null, null, null, null, null])
    expect(how({ ...change('sold'), ...FELL })).toBeNull()
    expect(how({ changes: [], freshStart: true })).toBe('back')
  })

  it('only leans towards what is somebody else\'s, and never to see what they have lost', () => {
    expect([how({ ...bea, first: true }), how({ ...bea, good: true }), how({ ...bea, ...change('floated') }), how({ ...bea, ...ROSE })]).toEqual(['glide', 'glide', 'glide', 'glide'])
    for (const what of ['bought', 'grown', 'done', 'sold', 'closed', 'run-down', 'works', 'snag', 'harmed'] as const) expect(how({ ...bea, ...change(what) })).toBeNull()
    expect(how({ ...bea, changes: [], freshStart: true })).toBeNull()
  })

  it('stays long enough to see one thing go and another come', () => {
    const swap: Partial<TownNews> = { changes: [{ what: 'sold', how: 'leaves', block: 1, wait: 0, seconds: 1.8, beacon: false }, ...news().changes] }
    expect(how(swap)).toBe('full')
  })

  it('does as the player has chosen', () => {
    expect([how({ first: true }, 'mine'), how({ ...bea, first: true }, 'mine'), how({ first: true }, 'none')]).toEqual(['full', null, null])
  })
})

describe('what comes before it', () => {
  const NOW = 1_000_000
  const at = (state: Partial<GameState>, more: Partial<Circumstances> = {}): Circumstances => ({ state: game({ turnId: 'bea', ...state }), myId: 'me', moving: false, cutOff: false, busy: false, answered: false, camera: 'free', now: NOW, ...more })
  const unasked = { asked: false, since: null }
  const asked = { asked: true, since: 1 }

  it('is nothing while somebody else thinks about their roll', () => {
    expect(isCalled(at({}), unasked)).toBe(false)
  })

  it.each<[string, Circumstances]>([
    ['their own turn', at({ turnId: 'me', turnNo: 2 })],
    ['a question to them', at({ phase: 'card', card: card({}), waiting: ['me'] })],
    ['a vote', at({ call: { byId: 'bea', yes: [], waiting: ['me'] } })],
    ['a pause', at({ pause: { byId: 'bea', agreed: [], on: false, until: NOW } })],
    ['their clock', at({ turnId: 'me', turnNo: 1, deadline: NOW + 5000 })],
    ['the end of the game', at({ phase: 'over' })],
    ['a lost connection', at({}, { cutOff: true })],
  ])('is %s, whether they asked to look or not', (_, circumstances) => {
    expect(isCalled(circumstances, { ...unasked, since: 1 })).toBe(true)
    expect(isCalled(circumstances, asked)).toBe(true)
  })

  it('is dice, a card, a panel and typing for somebody who did not ask, and not for somebody who did', () => {
    for (const circumstances of [at({}, { moving: true }), at({}, { busy: true }), at({ phase: 'choose' }), at({ phase: 'card', card: card({}), waiting: ['bea'] })]) {
      expect(isCalled(circumstances, unasked)).toBe(true)
      expect(isCalled(circumstances, asked)).toBe(false)
    }
  })

  it('is not a card that has been answered', () => {
    expect(isCalled(at({ phase: 'card', turnId: 'me', card: card({ taken: true }), waiting: ['me'] }, { answered: true }), { ...unasked, since: 1 })).toBe(false)
    expect(isCalled(at({ phase: 'card', card: card({ taken: true }), waiting: ['bea'] }, { answered: true }), unasked)).toBe(false)
  })

  it('is a card that came already taken, such as news of a business, for nobody has read it', () => {
    const cards = new CardWatch()
    const show = (id: string, taken: boolean, turnNo = 1) => {
      const state = game({ phase: 'card', turnId: 'bea', turnNo, card: card({ id, taken }), waiting: ['bea'] })
      cards.see(state)
      return cards.isAnswered(state)
    }
    expect([show('news', true), show('news', true)]).toEqual([false, false])
    expect([show('flat', false), show('flat', true)]).toEqual([false, true])
    expect(show('more-news', true)).toBe(false)
    expect(show('flat', true, 5)).toBe(false) // the same card again, on another turn
    expect(isCalled(at({ phase: 'card', card: card({ taken: true }), waiting: ['bea'] }), unasked)).toBe(true)
  })

  it('is whatever else has the camera, and for somebody who asked only being away at a real place', () => {
    expect([isCalled(at({}, { camera: 'taken' }), unasked), isCalled(at({}, { camera: 'taken' }), asked)]).toEqual([true, false])
    expect([isCalled(at({}, { camera: 'away' }), unasked), isCalled(at({}, { camera: 'away' }), asked)]).toEqual([true, true])
  })

  it('has words for each thing that keeps somebody who asks at the board', () => {
    const why = (circumstances: Circumstances) => new Visits(new Director()).whyNot(circumstances)
    expect(why(at({}))).toBeNull()
    expect(why(at({ turnId: 'me' }))).toBeNull() // they may look round before they roll
    expect([
      why(at({ pause: { byId: 'bea', agreed: [], on: true, until: NOW } })), why(at({ pause: { byId: 'bea', agreed: [], on: false, until: NOW } })), why(at({ call: { byId: 'bea', yes: [], waiting: [] } })),
      why(at({ phase: 'card', turnId: 'me', card: card({}), waiting: ['me'] })), why(at({ phase: 'choose', turnId: 'me' })), why(at({ turnId: 'me' }, { moving: true })),
      why(at({ turnId: 'me', deadline: NOW + 5000 })), why(at({}, { camera: 'away' })), why(at({ phase: 'over' })),
    ]).toEqual(['paused', 'pause', 'vote', 'card', 'choice', 'moving', 'needed', 'away', 'over'])
    expect(Object.values(WHY_NOT).every((words) => /^[A-Z].+[.]$/.test(words))).toBe(true)
  })
})

describe('the lease', () => {
  beforeEach(() => { vi.useFakeTimers({ now: 0 }) })
  afterEach(() => { vi.useRealTimers() })

  const begin = (players = ['me', 'bea', 'cy']) => {
    const director = new Director()
    const visits = new Visits(director)
    let circumstances: Circumstances = { state: game({ turnId: 'bea', players: players.map((id) => player(id)), race: { round: 1 } as never }), myId: 'me', moving: false, cutOff: false, busy: false, answered: false, camera: 'free', now: 0 }
    const now = (more: Partial<Circumstances> = {}, state: Partial<GameState> = {}) => {
      circumstances = { ...circumstances, now: Date.now(), ...more, state: { ...circumstances.state!, ...state } }
      visits.look(circumstances)
      return circumstances
    }
    return { director, visits, now, hear: (list: TownNews[], wanted: Wanted = 'all') => visits.hear(list, wanted, now()) }
  }
  const place = ({ director }: { director: Director }) => (director.visit?.subject.kind === 'town' ? director.visit.subject.playerId : null)

  it('goes, stays as long as the notes say, and comes home', async () => {
    const all = begin()
    all.hear([news()])
    expect(all.director.visit).toMatchObject({ subject: { kind: 'town', playerId: 'me', plot: 3 }, why: 'mine' })
    await vi.advanceTimersByTimeAsync(3300)
    expect(place(all)).toBe('me')
    await vi.advanceTimersByTimeAsync(200)
    expect(all.visits.trip).toBeNull()
    expect(all.director.visit).toBeNull()
  })

  it('has one trip for two things bought at once, and it is to one\'s own', () => {
    const all = begin()
    all.hear([news({ playerId: 'bea', first: true }), news()])
    expect(place(all)).toBe('me')
    all.visits.end()
    all.now()
    expect(place(all)).toBeNull()
  })

  it('waits for the dice, but not for ever', () => {
    const all = begin()
    all.now({ moving: true })
    all.hear([news()])
    expect(all.visits.awaits('me')).toBe(true)
    all.now({ moving: false })
    expect(place(all)).toBe('me')
    all.visits.end()
    all.now({ moving: true })
    all.hear([news()])
    vi.advanceTimersByTime(8001)
    all.now()
    expect(all.visits.awaits('me')).toBe(false)
    all.now({ moving: false })
    expect(place(all)).toBeNull()
  })

  it('lets a newer one take the place of what waits, though never one\'s own for somebody else\'s', () => {
    const all = begin()
    all.now({ moving: true })
    all.hear([news({ playerId: 'bea', first: true })])
    all.hear([news({ playerId: 'cy', first: true })])
    expect([all.visits.awaits('bea'), all.visits.awaits('cy')]).toEqual([false, true])
    all.hear([news()])
    all.hear([news({ playerId: 'cy', first: true })])
    expect(all.visits.awaits('me')).toBe(true)
  })

  it('goes to somebody else\'s town once in a round', () => {
    const all = begin()
    all.hear([news({ playerId: 'bea', first: true })])
    expect(place(all)).toBe('bea')
    all.visits.end()
    all.hear([news({ playerId: 'cy', first: true })])
    expect(place(all)).toBeNull()
    expect(all.visits.awaits('cy')).toBe(false)
    all.now({}, { race: { round: 2 } as never })
    all.hear([news({ playerId: 'cy', first: true })])
    expect(place(all)).toBe('cy')
  })

  it.each<[string, Partial<Circumstances>, Partial<GameState>]>([
    ['their turn begins', {}, { turnId: 'me', turnNo: 2 }], ['they are asked something', {}, { phase: 'card', card: card({}), waiting: ['me'] }],
    ['there is a vote', {}, { call: { byId: 'bea', yes: [], waiting: [] } }], ['dice are thrown', { moving: true }, {}],
    ['a card comes up', {}, { phase: 'card', card: card({}), waiting: ['bea'] }], ['the owner leaves', {}, { players: [player('me')] }],
  ])('comes home at once when %s', (_, more, state) => {
    const all = begin()
    all.hear([news({ playerId: 'bea', first: true })])
    expect(place(all)).toBe('bea')
    all.now(more, state)
    expect(all.director.visit).toBeNull()
    expect(all.visits.trip).toBeNull()
  })

  it('makes way for a hand or a key, unless they asked to be there', () => {
    const all = begin()
    all.hear([news()])
    all.visits.touched()
    expect(place(all)).toBeNull()
    expect(all.visits.go('bea', all.now())).toBe(true)
    all.visits.touched()
    expect(place(all)).toBe('bea')
  })

  it('takes them to any town they press, and lets them stay while others play', () => {
    const all = begin()
    expect(all.visits.go('cy', all.now())).toBe(true)
    vi.advanceTimersByTime(60_000)
    all.now({ moving: true })
    all.now({ moving: false }, { phase: 'card', card: card({}), waiting: ['bea'] })
    expect(place(all)).toBe('cy')
    all.now({}, { phase: 'roll', turnId: 'me', turnNo: 2, waiting: [], card: null })
    expect(place(all)).toBeNull()
    expect(all.visits.go('nobody', all.now())).toBe(false)
  })

  it('knows whether a visit had all of its time', async () => {
    const all = begin()
    all.hear([news()])
    await vi.advanceTimersByTimeAsync(3500)
    expect(all.visits.hadItsTime).toBe(true)
    all.hear([news()])
    expect(all.visits.hadItsTime).toBe(true) // of the last one that ended
    all.visits.touched()
    expect(all.visits.hadItsTime).toBe(false)
    all.hear([news()])
    all.director.ask({ kind: 'place', placeId: 'gleneagles' }, 'asked')
    await vi.advanceTimersByTimeAsync(0)
    expect([all.visits.trip, all.visits.hadItsTime]).toEqual([null, false])
  })

  it('waits for a journey that began by itself, rather than cut it short', () => {
    const all = begin()
    const journey = all.director.ask({ kind: 'place', placeId: 'gleneagles' }, 'mine')
    all.now({ camera: 'away' })
    all.hear([news()])
    expect(all.director.visit).toBe(journey)
    expect(all.visits.go('me', all.now())).toBe(false)
    journey.end()
    all.now({ camera: 'free' })
    expect(place(all)).toBe('me')
  })

  it('goes nowhere while something else has the camera', () => {
    const all = begin()
    const journey = all.director.ask({ kind: 'place', placeId: 'gleneagles' }, 'asked')
    all.hear([news()])
    expect(all.director.visit).toBe(journey)
    journey.end()
    expect(all.director.visit).toBeNull()
  })
})
