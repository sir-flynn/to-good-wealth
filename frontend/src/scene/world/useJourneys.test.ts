import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { mount } from '../../ui/logic/testMount'
import { player, race, state } from '../../ui/logic/testState'
import type { Destination } from '../../world'
import { director } from '../camera/director'
import { loan } from '../camera/loan'
import { endRoom, useCeremony } from '../honours/room'
import { useBoard } from '../store'
import type { Way } from './allowed'
import { askFor, AT_HOME, stayHere, useAway } from './away'
import { keepJournal, readJournal } from './journal'
import { STILLS } from './stills'
import { useJourneys, useShortStay } from './useJourneys'
import { useNeeded } from './useNeeded'

const place = (id: string): Destination => ({ id, name: `The ${id}`, where: '', told: '', credits: [], extracts: [] })
const [inn, barn] = ['inn', 'barn'].map(place)
const bot = player({ id: 'bot', bot: true })
const staying = (id: string): Partial<Player> => ({ residency: { place: { id, name: id }, nightly: 1, nights: 1, cost: 1, longest: 6, months: [], spent: 0, brought: 0 } as unknown as Player['residency'] })
/** The bot's turn, with nothing asked of anybody. */
const table = (me: Partial<Player> = {}, patch: Partial<GameState> = {}) => state([player(me), bot], { race: race({ round: 5 }), turnId: 'bot', phase: 'roll', waiting: [], turnNo: 9, ...patch })

let screen: ReturnType<typeof mount<{ way: Way }, ReturnType<typeof useJourneys>>>
/** What World does when the camera is given to a journey, and when it comes to an end. */
let stop = () => {}
const get = vi.fn()
/** How long a place takes to be made ready. */
let takes = 0
let way: Way = 'fly'
/** Lets time go by, with the page keeping up as it would. */
async function pass(ms: number) {
  screen.render({ way })
  for (let gone = 0; gone < ms; gone += 500) {
    await vi.advanceTimersByTimeAsync(500)
    screen.render({ way })
  }
}

beforeEach(() => {
  vi.useFakeTimers()
  way = 'fly'
  takes = 0
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  screen = mount(({ way }: { way: Way }) => useJourneys(way))
  Object.assign(document, { hidden: false, querySelector: () => null })
  useGame.setState({ state: table(), myId: 'me', status: 'open' })
  useAway.setState({ ...useAway.getInitialState(), destinations: [inn] })
  const watches = [
    director.watch(visit => {
      if (visit?.subject.kind === 'place') useAway.setState({ place: place(visit.subject.placeId), stage: 'turning' })
      else if (useAway.getState().place) useAway.setState(AT_HOME)
    }),
    useAway.subscribe(({ coming }, before) => {
      if (!coming || coming === before.coming) return
      get(coming)
      setTimeout(() => useAway.setState({ ready: coming }), takes)
    }),
  ]
  stop = () => watches.forEach(end => end())
  screen.render({ way: 'fly' })
})
afterEach(() => {
  screen.unmount()
  stop()
  director.setHand(false)
  director.setNeeded(false)
  director.leave('place', 'town', 'dream', 'board')
  keepJournal({ code: 'none', round: 0, flown: [], been: [] })
  get.mockReset()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const moveIn = (id = 'inn') => useGame.setState({ state: table(staying(id)) })
const away = () => useAway.getState().place?.id
const offered = () => screen.render({ way: 'fly' })?.id

describe('a journey that begins by itself', () => {
  it('fetches nothing until it has been quiet for a second, and then sets off', async () => {
    useBoard.setState({ moving: ['bot'] })
    moveIn()
    await pass(60_000)
    expect(get).not.toHaveBeenCalled()
    useBoard.setState({ moving: [] })
    await pass(500)
    expect(get).not.toHaveBeenCalled()
    await pass(1000)
    expect(get).toHaveBeenCalledWith('inn')
    expect(away()).toBe('inn')
  })

  it('fetches nothing for a page that is out of sight', async () => {
    Object.assign(document, { hidden: true })
    moveIn()
    await pass(60_000)
    expect(get).not.toHaveBeenCalled()
  })

  it('holds a place for a few minutes at most, and then only offers it', async () => {
    moveIn()
    await pass(1000)
    useBoard.setState({ moving: ['bot'] })
    await pass(119_000)
    expect(useAway.getState().coming).toBe('inn')
    await pass(2000)
    expect(useAway.getState().coming).toBeNull()
    useBoard.setState({ moving: [] })
    await pass(10_000)
    expect([away(), offered()]).toEqual([undefined, 'inn'])
  })

  it('only offers a place that could not be made time and again', async () => {
    takes = 200_000
    moveIn()
    await pass(5000)
    expect(offered()).toBeUndefined()
    useAway.setState({ hopeless: 'inn' })
    await pass(1000)
    expect([away(), offered(), useAway.getState().coming]).toEqual([undefined, 'inn', null])
    useAway.setState({ hopeless: null })
  })

  it('waits for as long as a slow machine takes to make the place ready', async () => {
    takes = 200_000
    moveIn()
    await pass(199_000)
    expect([away(), useAway.getState().coming]).toEqual([undefined, 'inn'])
    await pass(4000)
    expect(away()).toBe('inn')
  })

  it('is offered again when it was cut short, though it counts, and not once the place has been seen', async () => {
    moveIn()
    await pass(2000)
    expect(away()).toBe('inn')
    expect(readJournal()).toMatchObject({ flown: [{ place: 'inn', round: 5 }], been: [] })
    useAway.setState({ stage: 'out' })
    director.leave('place')
    expect(offered()).toBe('inn')
    await pass(10_000)
    expect(away()).toBeUndefined() // it does not begin by itself again so soon

    director.ask({ kind: 'place', placeId: 'inn' }, 'asked')
    useAway.setState({ stage: 'there' })
    director.leave('place')
    expect(readJournal()).toMatchObject({ flown: [{ place: 'inn', round: 5 }], been: ['inn'] })
    expect(offered()).toBeUndefined()
  })

  it('has its place seen at once in a still', async () => {
    way = 'still'
    moveIn(STILLS[0].id)
    await pass(2000)
    expect(useAway.getState().still).toBe(STILLS[0])
    expect(readJournal()).toMatchObject({ flown: [{ place: STILLS[0].id }], been: [STILLS[0].id] })
  })

  it('happens again in a rematch', async () => {
    moveIn()
    await pass(2000)
    useAway.setState({ stage: 'there' })
    director.leave('place')
    screen.unmount() // nothing of this is on the page in the lobby
    useGame.setState({ state: table({}, { phase: 'lobby', turnNo: 0, race: race({ round: 0 }) }) })
    useGame.setState({ state: table({}, { race: race({ round: 1 }) }) })
    screen = mount(({ way }: { way: Way }) => useJourneys(way))
    Object.assign(document, { hidden: false, querySelector: () => null })
    screen.render({ way: 'fly' })
    useGame.setState({ state: table({}, { race: race({ round: 6 }) }) })
    useGame.setState({ state: table(staying('inn'), { race: race({ round: 6 }) }) })
    await pass(2000)
    expect(away()).toBe('inn')
  })
})

describe('when something else has the camera', () => {
  it('waits for as long as another place is being made ready for somebody who asked for it', async () => {
    askFor(barn)
    moveIn()
    await pass(30_000)
    expect([away(), useAway.getState().coming]).toEqual([undefined, null])
    stayHere()
    await pass(2000)
    expect(away()).toBe('inn')
  })

  it.each<[string, () => () => void]>([
    ['the wide view', () => director.ask({ kind: 'board', view: 'wide' }, 'asked').end],
    ['a visit to a town', () => director.ask({ kind: 'town', playerId: 'bot' }, 'mine').end],
    ['the way home from a town', () => {
      loan.lent = true
      return () => { loan.lent = false }
    }],
    ['a ceremony on the board', () => {
      useCeremony.setState({ playerId: 'bot' })
      return endRoom
    }],
    ['a hand on the picture', () => {
      director.setHand(true)
      return () => director.setHand(false)
    }],
  ])('waits for %s, and sets off after it', async (_, take) => {
    const giveBack = take()
    const visit = director.visit
    moveIn()
    await pass(30_000)
    expect([away(), director.visit]).toEqual([undefined, visit])
    giveBack()
    await pass(2000)
    expect(away()).toBe('inn')
  })

  it('tries again when the camera goes while the sheet of a phone is folding', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    moveIn()
    await pass(1500)
    expect(useAway.getState().folded).toBe(true)
    const town = director.ask({ kind: 'town', playerId: 'bot' }, 'mine')
    await pass(5000)
    expect([away(), director.visit, useAway.getState().folded]).toEqual([undefined, town, false])
    town.end()
    await pass(5000)
    expect(away()).toBe('inn')
  })

  it('is not put off by a newer moment at a place that cannot be visited', async () => {
    useBoard.setState({ moving: ['bot'] })
    moveIn()
    useGame.setState({ state: table(staying('barn'), { turnNo: 10 }) })
    useBoard.setState({ moving: [] })
    await pass(2000)
    expect(away()).toBe('inn')
  })

  it('goes to the newest of those that can be', async () => {
    useAway.setState({ destinations: [inn, barn] })
    useBoard.setState({ moving: ['bot'] })
    moveIn()
    useGame.setState({ state: table(staying('barn'), { turnNo: 10 }) })
    useBoard.setState({ moving: [] })
    await pass(2000)
    expect(away()).toBe('barn')
  })
})

describe('a place that is made ready while the game goes on', () => {
  it('keeps somebody at the table whose turn comes meanwhile, but not on the turn they asked on', async () => {
    const turn = (turnNo: number, turnId: string) => useGame.setState({ state: { ...useGame.getState().state!, phase: 'roll', turnNo, turnId, deadline: 0, players: useGame.getState().state!.players.map(player => ({ ...player, bot: false, connected: true })) } })
    const [me, other] = [useGame.getState().myId!, useGame.getState().state!.players.find(({ id }) => id !== useGame.getState().myId)!.id]
    const needed = mount(() => useNeeded())
    turn(20, other)
    needed.render({})
    useAway.setState({ getting: { id: 'inn' } as never })
    turn(21, me)
    expect(useAway.getState().needed).toBe('table')
    turn(22, other)
    expect(useAway.getState().needed).toBeNull()
    useAway.setState({ getting: null })
    turn(23, me)
    useAway.setState({ getting: { id: 'inn' } as never })
    turn(23, me)
    expect(useAway.getState().needed).toBeNull()
    useAway.setState({ getting: null })
    needed.unmount()
  })
})

describe('a lost connection', () => {
  it('calls them home, and keeps them there until it is back', async () => {
    const needed = mount(() => useNeeded())
    needed.render({})
    const journey = director.ask({ kind: 'place', placeId: 'inn' }, 'asked')
    useAway.setState({ folded: true })
    expect([director.visit, useAway.getState().needed]).toEqual([journey, null])
    useGame.setState({ status: 'reconnecting' })
    expect([director.visit, useAway.getState().needed, useAway.getState().wish]).toEqual([null, 'cut off', null]) // home already, so there is nothing to hurry
    const early = director.ask({ kind: 'place', placeId: 'inn' }, 'asked')
    expect(director.visit).toBeNull()
    early.end()
    useGame.setState({ status: 'open' })
    expect(useAway.getState().needed).toBeNull()
    needed.unmount()
  })
})

describe('a short stay', () => {
  class Part extends EventTarget { constructor(private readonly within: boolean) { super() } closest() { return this.within ? this : null } }
  const page = new EventTarget()
  const touch = (type: string, within: boolean) => page.dispatchEvent(Object.defineProperty(new Event(type), 'target', { value: new Part(within) }))
  let stay: ReturnType<typeof mount<{ there: boolean }, void>>
  beforeEach(() => {
    vi.stubGlobal('Element', Part)
    vi.stubGlobal('addEventListener', page.addEventListener.bind(page))
    vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page))
    stay = mount(({ there }: { there: boolean }) => useShortStay(there, false))
    director.ask({ kind: 'place', placeId: 'inn' }, 'mine')
    useAway.setState({ itself: true })
  })
  afterEach(() => stay.unmount())

  it('ends by itself', () => {
    stay.render({ there: true })
    vi.advanceTimersByTime(5000)
    expect(away()).toBeUndefined()
  })
  it.each([['focusin', true], ['pointerdown', true], ['pointerdown', false], ['wheel', false]])('is held by %s, within the panel: %s', (type, within) => {
    stay.render({ there: true })
    touch(type, within)
    stay.render({ there: true })
    vi.advanceTimersByTime(60_000)
    expect(away()).toBe('inn')
  })
  it('is held by whoever takes the panel in hand on the way there, and ended by a press on the picture', () => {
    stay.render({ there: false })
    touch('focusin', true)
    stay.render({ there: true })
    vi.advanceTimersByTime(60_000)
    expect(away()).toBe('inn')
    useAway.setState({ itself: true })
    stay.render({ there: false })
    touch('pointerdown', false)
    expect(away()).toBeUndefined()
  })
})
