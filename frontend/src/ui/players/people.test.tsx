import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Craze, GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Reputation } from '../fame/Reputation'
import { LettersPanel } from '../letter/LettersPanel'
import { quarters } from '../logic/testEmpire'
import { player, race, score, stamps, state } from '../logic/testState'
import { RaceDialog } from '../race/RaceDialog'
import { publicPlayer } from '../table/public'
import { PlayerRow } from './PlayerRow'
import { Everybody, One } from './TableDialog'
import { busyWords, coversWords, nameWords, nextWords, toGoWords, towards } from './them'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const html = (node: ReactNode) => renderToStaticMarkup(node)
const words = (node: ReactNode) => html(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')
const known = (reputation: number) => ({ reputation, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] })
const me = player({ ring: 'outer', cash: 640_000, fame: known(58) })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer', cash: 212_000, stamps: stamps(2), fame: known(47) })
const cy = player({ id: 'cy', name: 'Cy', cash: 8123, bot: true, finances: { passive: 620, income: 0, expenses: 1000, cashflow: 0 } })
const table = (patch: Partial<GameState> = {}, them: Player[] = [me, bea, cy]) =>
  state(them, { phase: 'roll', race: race(), quarters: quarters(), scores: [score('bea', 'Bea', { freedom: 10, kept: 5, total: 15, pays: 196_000 }), score('me', 'Marlowe', { freedom: 10, total: 10 }), score('cy', 'Cy')], ...patch })
const close = () => {}
const mine = (told: Partial<Mine> | null) => Object.assign(useGame.getInitialState(), { mine: told })
afterEach(() => { mine(null) })

it('opens a place card to what everybody may know, and to what would bring the next points', () => {
  const page = words(<One state={table()} me={me} seat={1} onClose={close} />)
  for (const part of ['1st of 3', 'Cash £212,000', 'What they run pays £196,000 each payday', 'Freedom 10 Business and property 5', 'Reputation 47, Known', 'Runs The Harbour', 'Starbonne £7,000,000 2 of 8 stamps', 'Their next 5 points: £54,000 more a payday from what they run.']) expect(page).toContain(part)
  const own = words(<One state={table()} me={me} seat={0} onClose={close} />)
  expect(own).toContain('Your reputation')
  expect(own).not.toContain('a present')
})

it('has a way to who counts on them for somebody in The Grind, who has no plate', () => {
  const owner = player({ relying: [{ group: 'staff', name: 'Staff', size: 1, why: 'you hired them' }] })
  const page = words(<One state={table({}, [owner, bea])} me={owner} seat={0} onClose={close} />)
  expect(page).toContain('Who counts on you')
  expect(page).not.toMatch(/Your reputation|In court/)
  expect(words(<Reputation state={table({}, [owner, bea])} me={owner} onClose={close} at="counting" />)).toMatch(/Who counts on you.*Staff Small You hired them\./)
})

it('lists everybody by their seats, one of them open, and nobody’s cash but theirs', () => {
  const page = words(<Everybody state={table()} me={me} onClose={close} />)
  expect(page.search('Marlowe, you')).toBeLessThan(page.search('Bea'))
  expect(page.search('Bea')).toBeLessThan(page.search('Cy, bot'))
  expect(page).toContain('£212,000') // the first of the others
  expect(page).not.toMatch(/£640,000|£8,123/)
  expect(page).toContain('What they own covers 62% of what they spend')
  expect(words(<Everybody state={table({ turnId: 'cy' })} me={me} onClose={close} />)).toContain('£8,123') // whoever is playing
  expect(html(<Everybody state={table()} me={me} onClose={close} />).match(/aria-expanded="true"/g)).toHaveLength(1)
})

it('says "you" of what this player runs, and "they" of anybody else', () => {
  const now = table({ scores: [score('me', 'Marlowe', { pays: 286_000 }), score('bea', 'Bea', { pays: 196_000 })] })
  const row = (them: Player) => words(<PlayerRow them={publicPlayer(them)} state={now} me={them === me} open onToggle={close} />)
  expect(row(me)).toContain('What you run pays £286,000')
  expect(row(bea)).toContain('What they run pays £196,000')
})

it('can be opened alone, without a race, and after somebody has gone', () => {
  const alone = state([me])
  expect(words(<Everybody state={alone} me={me} onClose={close} />)).not.toContain('The race')
  expect(words(<One state={alone} me={me} seat={0} onClose={close} />)).toContain('No points yet')
  const left = table({}, [me, bea]) // whose score is still there
  expect(words(<RaceDialog state={left} me={me} onClose={close} />)).toMatch(/Marlowe \(you\).*Bea.*Cy 3rd 0/)
})

it('keeps what has happened in the post, and not with everybody', () => {
  const now = table({ log: [{ seq: 1, playerId: 'bea', text: 'Bea bought a stall.' }] })
  expect(words(<Everybody state={now} me={me} onClose={close} />)).not.toContain('Bea bought a stall.')
  expect(words(<LettersPanel state={now} me={me} onClose={close} />)).toMatch(/What has happened Your letters.*Bea bought a stall\./)
})

it('opens the post at the letters once there are any', () => {
  const open = () => html(<LettersPanel state={table()} me={me} onClose={close} />).match(/aria-selected="true"[^>]*>([^<]+)/)?.[1]
  expect(open()).toBe('What has happened')
  mine({ letters: 1 })
  expect(open()).toBe('Your letters')
})

it('says last in the race what may come out, and offers to finish early only on a turn of one’s own before the dice', () => {
  mine({ secrets: [{ kind: 'scheme', title: 'A quiet island' }] })
  const sheet = (patch: Partial<GameState> = {}) => words(<RaceDialog state={table(patch)} me={me} onClose={close} />)
  expect(sheet()).toMatch(/Finish early What may come out at the end Only you can see this\..*A quiet island\s*(Close\s*)?$/)
  for (const patch of [{ turnId: 'bea' }, { phase: 'card' as const }, { callIn: 3 }, { closing: { left: 1 } }]) expect(sheet(patch)).not.toContain('Finish early')
})

it('says how long somebody’s fame still lasts, and nothing of it once it is over or spoilt', () => {
  const famous = (craze: Partial<Craze>) => ({ ...bea, craze: { minutes: 30, left: 2, ...craze } as Craze })
  const said = (them: Player) => words(<One state={table({}, [me, them, cy])} me={me} seat={1} onClose={close} />) + words(<Everybody state={table({}, [me, them, cy])} me={me} seat="bea" onClose={close} />)
  expect(said(famous({})).match(/30 minutes of fame/g)).toHaveLength(2)
  expect(said(famous({ minutes: 120 }))).toContain('Famous for good')
  for (const gone of [famous({ spoiled: true }), famous({ ended: 'kept' as Craze['ended'] }), bea]) expect(said(gone)).not.toMatch(/fame|[Ff]amous/)
})

it('says of nobody that they play, or what would come next, once the game is over', () => {
  const end = table({ phase: 'over', turnId: 'bea' })
  const page = words(<One state={end} me={me} seat={1} onClose={close} />) + words(<Everybody state={end} me={me} onClose={close} />)
  expect(page).not.toMatch(/Your turn|Playing now|Pause|next \d+ points/)
})

it('has words for every way of being busy', () => {
  const now = table({ turnId: 'bea' })
  const busy = (patch: Partial<Player>, mineToo = false) => busyWords(publicPlayer({ ...cy, bot: false, ...patch }), now, mineToo)
  expect(busy({ connected: false })).toBe('Lost their connection')
  expect(busy({ connected: false, asleep: true })).toBe('Gone to bed')
  expect(busy({ still: true })).toBe('Gone quiet')
  expect(busy({ skipTurns: 2, skipWhy: 'freshStart' })).toBe('Misses 2 turns, starting again')
  expect(busy({ id: 'bea' })).toBe('Playing now')
  expect(busy({ id: 'bea' }, true)).toBe('Your turn')
  expect(busy({})).toBeNull()
})

it('reckons the rest from public figures, at their edges', () => {
  const now = table()
  const dream = now.dreams[0]
  const at = (reputation: number) => nameWords(publicPlayer({ ...bea, fame: known(reputation) }))
  expect([at(29), at(30), at(59), at(60)]).toEqual(['29, Doubted', '30, Known', '59, Known', '60, Trusted'])
  expect(toGoWords(publicPlayer(bea), dream)).toBe('£6,788,000 and 6 stamps')
  expect(toGoWords(publicPlayer({ ...bea, cash: 9_000_000, stamps: stamps(7) }), dream)).toBe('1 stamp')
  expect(toGoWords(publicPlayer({ ...bea, cash: 9_000_000, stamps: stamps(9) }), dream)).toBe('Only to reach it')
  expect(toGoWords(publicPlayer({ ...bea, dreamTurn: 9 }), dream)).toBeNull()
  expect(towards(publicPlayer({ ...bea, cash: -50, stamps: [] }), dream)).toBe(0)
  const broke = publicPlayer({ ...cy, finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 }, comebacks: [{ kind: 'broke', points: 5 }, { kind: 'case', points: 5, back: true }] })
  const covers = (passive: number, me = false) => coversWords(publicPlayer({ ...cy, finances: { passive, income: 0, expenses: 1000, cashflow: 0 } }), me)
  expect([covers(-5), covers(899), covers(900), covers(1000)].map((line) => /covers (.*) of/.exec(line)![1])).toEqual(['0%', '89%', '90% or more', '90% or more'])
  expect(covers(950, true)).toBe('What you own covers 95% of what you spend')
  expect(coversWords(broke, true)).toContain('100%')
  expect(nextWords(now, broke, false)).toEqual(['Their next 10 points: leaving The Grind.', '5 more points for coming back from going broke.'])
  expect(nextWords({ ...now, encore: { rounds: 1 } }, broke, false)).toEqual([])
  const top = table({ scores: [score('bea', 'Bea', { pays: 9_000_000 })] })
  expect(nextWords(top, publicPlayer(bea), false)).toEqual([])
})

it('shows a case alone to somebody nobody has heard of', () => {
  const sued = player({ grounds: [{ id: 'g', kind: 'works', byId: 'bea', what: 'Noise.', harm: 10, left: 1, seen: 'A hole.', fee: 1, win: 1, lose: 1 }] })
  expect(words(<Reputation state={table({}, [sued, bea])} me={sued} onClose={close} at="court" />)).toMatch(/^ In court You could sue/)
  const nobody = player()
  expect(words(<Reputation state={table({}, [nobody, bea])} me={nobody} onClose={close} />)).toContain('Nobody has heard of you yet.')
})
