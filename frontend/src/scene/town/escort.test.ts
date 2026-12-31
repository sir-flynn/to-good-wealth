import { PerspectiveCamera, Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { card, game, player } from '../../audio/director/fixtures'
import type { GameState, Happening, Holding } from '../../net/protocol'
import { Director } from '../camera/director'
import { loan } from '../camera/loan'
import { rollMs } from '../timing'
import type { Block, Grounds, Island } from './beacon/grounds'
import { Buyers, changesIn, type TownNews } from './changes'
import { CameraCoach } from './Coach'
import { Escort } from './Escort'
import { CardWatch, tripFor, Visits } from './visits'
import steps from './visitsGame.json'

const PICTURE_MS = 50
/** How long the board may take to be back once something is waiting: the 0.6 seconds of the notes, and the pictures at either end. */
const SOON_MS = 600 + 2 * PICTURE_MS
const HOME = new Vector3(-8, 8, 18)

const island: Island = { at: new Vector3(-26, 0, -11.5), turn: 1.15, reach: 5.5, high: 3 }
const block: Block = { at: new Vector3(-25, 0.3, -11), turn: 1.4, wide: 1.2, deep: 1.1, high: 1.7 }

beforeEach(() => { vi.useFakeTimers({ now: 0 }) })
afterEach(() => {
  vi.useRealTimers()
  loan.lent = false
})

/** A page with a camera that really goes, and a table that a test can change. Nothing of what calls somebody home is asked of the code under test. */
function sitDown(myId: string, first: GameState) {
  const director = new Director()
  const visits = new Visits(director)
  const cards = new CardWatch()
  const camera = new PerspectiveCamera(44, 1.6, 0.5, 500)
  camera.position.copy(HOME)
  const grounds: Grounds = { island: () => island, block: () => block, piece: () => null }
  const coach = new CameraCoach(camera, () => ({ target: new Vector3() }), grounds)
  Object.assign(coach.room, { width: 1440, height: 900 })
  const escort = new Escort(visits, coach)
  let state = first
  let movingUntil = 0
  const around = () => ({ state, myId, moving: Date.now() < movingUntil, cutOff: false, busy: false, answered: cards.isAnswered(state), camera: 'free' as const, now: Date.now() })
  const page = {
    visits, coach, escort, director,
    get state() { return state },
    get isMoving() { return Date.now() < movingUntil },
    /** Whether the board has its camera, and it is where it was. */
    get isHome() { return !loan.lent && camera.position.distanceTo(HOME) < 1e-6 },
    become(more: Partial<GameState>) { cards.see(state = { ...state, ...more }) },
    roll(ms: number) { movingUntil = Date.now() + ms },
    hear(news: TownNews[]) { visits.hear(news, 'all', around()) },
    ask: (playerId: string) => visits.go(playerId, around()),
    async pictures(ms: number, each = () => {}) {
      for (const until = Date.now() + ms; Date.now() < until;) {
        await vi.advanceTimersByTimeAsync(PICTURE_MS)
        escort.follow(around(), false)
        coach.step(PICTURE_MS / 1000, false)
        each()
      }
    },
    /** Milliseconds until the board has its camera again. */
    async untilHome() {
      const from = Date.now()
      while (!page.isHome && Date.now() - from < 20_000) await page.pictures(PICTURE_MS)
      return Date.now() - from
    },
  }
  cards.see(state)
  return page
}
type Page = ReturnType<typeof sitDown>

const bought = (playerId = 'me'): TownNews => ({
  playerId, changes: [{ what: 'bought', how: 'rises', block: 3, wait: 0, seconds: 3.2, beacon: true }], seconds: 3.2, rank: { was: 'hamlet', now: 'hamlet' }, first: true, good: false,
  freshStart: false, owned: [],
})

describe('how soon the board is back', () => {
  const table = () => game({ turnId: 'bea', turnNo: 4, players: ['me', 'bea', 'cy'].map((id) => player(id)), race: { round: 1 } as never })
  const WAYS: [string, (page: Page) => void][] = [
    ['a touch, or a key', ({ escort }) => escort.touched(false)],
    ['Escape', ({ escort }) => escort.end(false)],
    ['a vote', (page) => page.become({ call: { byId: 'bea', yes: [], waiting: ['me'] } })],
    ['their own turn', (page) => page.become({ turnId: 'me', turnNo: 5 })],
    ['a question', (page) => page.become({ phase: 'card', card: card({}), waiting: ['me'] })],
    ['news that is already taken', (page) => page.become({ phase: 'card', card: card({ taken: true }), waiting: ['bea'] })],
    ['the dice', (page) => page.roll(3000)],
  ]
  /** Milliseconds from setting off. A first visit of 5.8 seconds stops half way home, for as long as it takes to read a line. */
  const MOMENTS: [string, number, string][] = [['on the way there', 700, 'there'], ['there', 3000, 'staying'], ['where the first visit stops', 8000, 'pausing'], ['on the way home', 10_100, 'home']]

  describe.each(WAYS)('after %s', (_, happens) => {
    it.each(MOMENTS)('%s, on the first visit', async (_, ms, stage) => {
      const page = sitDown('me', table())
      page.hear([bought()])
      await page.pictures(ms)
      expect(page.coach.stage).toBe(stage)
      happens(page)
      expect(await page.untilHome()).toBeLessThanOrEqual(SOON_MS)
    })
    it.each([['there', 3000, 'staying'], ['on the way home', 6200, 'home']])('%s, on a later one', async (_, ms, stage) => {
      const page = sitDown('me', table())
      page.hear([bought()])
      await page.pictures(12_000)
      expect(page.isHome).toBe(true)
      page.hear([bought()])
      await page.pictures(ms)
      expect(page.coach.stage).toBe(stage)
      happens(page)
      expect(await page.untilHome()).toBeLessThanOrEqual(SOON_MS)
    })
  })

  it('is not hurried by the turn on which they bought it, for as long as the visit lasts', async () => {
    const page = sitDown('me', { ...table(), turnId: 'me' })
    page.hear([bought()])
    await page.pictures(5700)
    expect(page.coach.stage).toBe('staying')
    await page.pictures(1000)
    expect(page.coach.stage).toBe('pausing')
    page.become({ turnId: 'bea', turnNo: 5 })
    await page.pictures(500)
    expect(page.coach.stage).toBe('pausing') // somebody else is thinking about their roll
    page.become({ turnId: 'me', turnNo: 6 })
    expect(await page.untilHome()).toBeLessThanOrEqual(SOON_MS)
  })

  it('stops only after a visit that had all of its time, and only once', async () => {
    const page = sitDown('me', table())
    page.hear([bought()])
    await page.pictures(2000)
    page.escort.touched(false)
    await page.pictures(100)
    expect(page.coach.stage).toBe('home')
    await page.untilHome()
    for (const stage of ['pausing', 'home']) {
      page.hear([bought()])
      await page.pictures(6000)
      expect(page.coach.stage).toBe(stage)
      await page.untilHome()
    }
  })

  it('leaves somebody who asked to be there alone, but for their own turn, a vote, and Escape', async () => {
    for (const [name, happens] of WAYS) {
      const page = sitDown('me', table())
      expect(page.ask('cy')).toBe(true)
      await page.pictures(4000)
      happens(page)
      const stays = ['a touch, or a key', 'news that is already taken', 'the dice'].includes(name)
      expect([name, (await page.untilHome()) <= SOON_MS]).toEqual([name, !stays])
      page.escort.end(false)
      await page.untilHome()
    }
  })
})

// A whole game between four bots, written down by backend/internal/game/town_game_test.go.
type Step = Pick<GameState, 'turnNo' | 'turnId' | 'phase' | 'waiting'> & {
  round: number; card: { id: string; taken?: boolean } | null; roll?: NonNullable<GameState['lastRoll']>; happened?: Happening[]
  players?: { id: string; ring: 'inner' | 'outer'; children: number; holdings: Holding[] }[]
}
const GAME = steps as unknown as Step[]
const [THINKS, READS, MOVES_ON] = [600, 1800, 4000] // as in backend/internal/room/timings.go

describe.each(['p0', 'p1', 'p2', 'p3'])('a whole game, as %s sees it', (myId) => {
  it('has no more visits than the notes allow, and none that holds anything up', async () => {
    const page = sitDown(myId, game({ players: ['p0', 'p1', 'p2', 'p3'].map((id) => player(id)), race: { round: 1, headStart: true } as never }))
    const buyers = new Buyers()
    const went: { playerId: string; why: string; round: number; from: number; until: number }[] = []
    let [worthIt, away, firsts] = [0, 0, 0]
    /** The turn on which the camera left the board, and the card of this turn that has been seen before it was taken. */
    let [leftOn, unread] = [0, '']
    let calledAt: number | null = null
    page.director.watch((visit) => {
      const last = went.at(-1)
      if (last && last.until < 0) last.until = Date.now()
      if (visit?.subject.kind === 'town') went.push({ playerId: visit.subject.playerId, why: visit.why, round: page.state.race!.round, from: Date.now(), until: -1 })
    })
    const watch = () => {
      const { phase, turnId, turnNo, waiting, card: up } = page.state
      if (page.isHome) leftOn = turnNo
      else away += PICTURE_MS
      const isToBeRead = phase === 'card' && !(up?.taken && unread === `${turnNo} ${up.id}` && waiting.every((id) => id === turnId))
      const isCalled = page.isMoving || phase === 'choose' || isToBeRead || (turnId === myId && phase === 'roll' && turnNo !== leftOn)
      calledAt = isCalled && !page.isHome ? calledAt ?? Date.now() : null
      if (calledAt !== null) expect(Date.now() - calledAt).toBeLessThanOrEqual(SOON_MS)
    }

    for (const [i, step] of GAME.entries()) {
      const before = page.state
      const towns = new Map(step.players?.map((town) => [town.id, town]))
      const { round, turnNo, turnId, phase, waiting, happened = [] } = step
      if (step.card && !step.card.taken) unread = `${turnNo} ${step.card.id}`
      page.become({
        turnNo, turnId, phase, waiting, race: { ...before.race!, round }, card: step.card && card({ id: step.card.id, taken: step.card.taken }), lastRoll: step.roll ?? before.lastRoll,
        players: before.players.map((each) => ({ ...each, ...towns.get(each.id) })),
      })
      if (step.roll) page.roll(rollMs(step.roll))
      buyers.meet(page.state)
      const seen = i ? changesIn(before, page.state, happened, buyers) : []
      buyers.note(page.state, happened)
      firsts += seen.filter(({ first }) => first).length
      worthIt += seen.filter((each) => each.playerId === myId && tripFor(each, myId, 'all')).length
      page.hear(seen)
      // the room moves on by its own clock, whatever the camera does
      await page.pictures((step.roll ? rollMs(step.roll) : 0) + (phase !== 'card' ? THINKS : step.card?.taken ? MOVES_ON : READS), watch)
    }

    const theirs = went.filter(({ why }) => why === 'theirs')
    const mine = went.filter(({ why }) => why === 'mine')
    expect(Math.max(...GAME.map(({ round }) => round))).toBe(53)
    expect(firsts).toBeLessThanOrEqual(4)
    expect(new Set(theirs.map(({ round }) => round)).size).toBe(theirs.length)
    expect(theirs.every(({ playerId }) => playerId !== myId)).toBe(true)
    expect(mine.length).toBeLessThanOrEqual(worthIt)
    expect(mine.length).toBeGreaterThan(0)
    expect(theirs.length).toBeGreaterThan(0)
    for (const { why, from, until } of went) expect(until - from).toBeLessThanOrEqual((why === 'mine' ? 5800 : 3000) + 2 * PICTURE_MS)
    // worth going for, and a small part of the evening, the way there and the way home included
    expect(went.filter(({ from, until }) => until - from >= 2500).length).toBeGreaterThan(went.length / 2)
    expect(away).toBeLessThan(150_000)
  })
})
