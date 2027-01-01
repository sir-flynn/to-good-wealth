import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, expect, it, vi } from 'vitest'
import type { GameState, Player, Space } from '../../net/protocol'
import { HowToPlay } from '../help/HowToPlay'
import { buildShut, nextPart, thanksWords, waitsFor } from '../logic/landmarks'
import { builtNews, openedByOthers, openedWords } from '../logic/landmarkNews'
import { nextPoints } from '../logic/race'
import { landmarks } from '../logic/testEmpire'
import { card, holding, player, race, score, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { HoldingSheet } from '../works/HoldingSheet'
import { LandmarksDialog } from './LandmarksDialog'
import { Cards } from '../table/stages/dealt'
import { LastBuys } from '../race/LastBuys'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1')
const me = player({ ring: 'outer', dreamTurn: 1, cash: 2_000_000, building: { cost: 1_400_000, bought: 2, most: 5 } })
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const table = (patch: Partial<GameState> = {}, who: Player = me) => state([who, bea], { phase: 'roll', race: race({ round: 10 }), landmarks: landmarks(), scores: [score('me', 'Marlowe'), score('bea', 'Bea')], ...patch })
const sheet = (patch: Partial<GameState> = {}, who = me) => renderToStaticMarkup(<LandmarksDialog state={table(patch, who)} me={who} onClose={() => {}} />)
const read = (html: string) => words(<div dangerouslySetInnerHTML={{ __html: html }} />)

it('shows what is on offer, what it costs and brings, who has paid, and what works already', () => {
  const page = read(sheet())
  for (const part of [
    'Your next part', '£1,400,000', '2 of 5', 'Pay for a part of the Tram. £1,400,000, for 5 points', 'Pay for a part of the Workshop. £1,400,000, for 5 points. It is the last one, so it opens for everybody',
    'The Tram Builders get there sooner', '1 of 3 parts paid for. Bea Free Free', 'You Bea Free', 'Finished, and working for everybody The Ferry. Visiting a place costs half.', 'Still to come The Lookout.',
  ]) expect(page).toContain(part)
})

it('keeps the button of a part that is too dear, and says how much is missing', () => {
  const page = sheet({}, { ...me, cash: 400_000 })
  expect(read(page)).toContain('£1,000,000 short')
  expect(page.match(/aria-disabled="true"/g)).toHaveLength(2)
})

it('says why nothing can be bought now, and has no buttons that would be refused', () => {
  const shut = (patch: Partial<GameState>, who = me) => { const page = sheet(patch, who); expect(page).not.toContain('Pay for a part of'); return read(page) }
  expect(shut({ turnId: 'bea' })).toContain("It is Bea's turn. You can build on yours, before you roll.")
  expect(shut({ phase: 'card' })).toContain('You have rolled.')
  expect(shut({}, { ...me, building: { cost: 1, bought: 2, most: 5, from: 12 } })).toContain('You can again from round 12.')
  expect(shut({}, { ...me, building: { cost: 1, bought: 5, most: 5 } })).toContain('You have paid for 5 parts, which is as many as anybody may.')
  expect(shut({}, player())).toContain('You can build once you are in The Good Life.')
  expect(shut({ landmarks: landmarks().map((each) => ({ ...each, open: false, done: 3 })) })).toContain('There is nothing left to build.')
  expect(shut({ encore: { rounds: 1 } })).not.toContain('Still to come')
})

it('sells one part in the last round, and not a second', () => {
  const last = (who: Player) => { const now = table({ closing: { left: 1 } }, who); return [buildShut(now, who), nextPart(now, who)?.cost] }
  const waiting = { ...me, building: { ...me.building!, from: 13 } }
  expect(waitsFor(table({}, waiting), waiting)).toBe(13)
  expect(last(me)).toEqual([null, 1_400_000])
  expect(last(waiting)).toEqual(['You have built something in this round already, and there is no other to come.', undefined])
})

it('offers a part before the roll to whoever has the money, and not to anybody else', () => {
  const panel = (who: Player, patch: Partial<GameState> = {}) => words(<ActionPanel state={table({ turnNo: 9, ...patch }, who)} me={who} moving={false} />)
  expect(panel(me)).toContain('Build a part of a landmark, £1.4m 5 points for good. On offer: the Tram or the Workshop.')
  expect(panel({ ...me, cash: 1000 })).not.toContain('Build a part')
  expect(words(<LastBuys state={table({ turnNo: 9, closing: { left: 1 } }, me)} me={me} />)).toContain('The Workshop. Pay for a part for £1.4m. +5')
})

it('counts a part among the next points, for as long as one can still be bought', () => {
  const steps = (who: Player, patch: Partial<GameState> = {}) => nextPoints(table(patch, who), who).filter(({ id }) => id === 'part')
  expect(steps(me)[0]).toMatchObject({ points: 5, done: 1, short: 'a part of the Workshop, £1.4m' })
  expect(steps({ ...me, cash: 400_000 })[0].words).toBe('Pay for a part of the Tram or the Workshop. It costs you £1.4m today, and you are £1m short.')
  expect(steps({ ...me, building: { ...me.building!, from: 12 } })[0]).toMatchObject({ done: 0, words: expect.stringContaining('again from round 12') })
  expect(steps(me, { closing: { left: 1 }, phase: 'card' })).toEqual([])
  expect(steps(player())).toEqual([])
  expect(nextPart(table({ encore: { rounds: 1 } }), me)).toBeNull()
})

it('thanks a finished landmark for what it saves, and only where it does', () => {
  const place = { id: 'x', name: 'Skerry', category: 'landmark' } as unknown as Space['place']
  const outer = [{ kind: 'visit', label: 'Skerry', place, price: 80_000 }] as unknown as Space[]
  const visit = (cost: number) => thanksWords(table({ outer }), card({ kind: 'visit', place, cost }))
  expect(visit(40_000)).toBe('Half price, thanks to the Ferry. It was £80,000.')
  expect(visit(80_000)).toBeNull()
  const mend = card({ kind: 'repair', repair: { answers: ['Mend it'], costs: [100] } })
  expect(thanksWords(table(), mend)).toBeNull()
  const all = table({ landmarks: landmarks().map((each) => ({ ...each, done: 9 })) })
  expect(thanksWords(all, mend)).toBe('Half price, thanks to the Workshop.')
  expect(thanksWords(all, { ...mend, vat: 'due' } as typeof mend)).toBeNull()
  const deal = card({ kind: 'property', sayso: true, approach: { fee: 0, clues: [], pays: 0 } })
  expect(thanksWords(all, deal)).toBe('Looking into it costs nothing, thanks to the Lookout.')
  expect(thanksWords(table(), deal)).toBeNull()
})

it('says when the Tram brings the builders sooner, and the Workshop halves putting something right', () => {
  const all = table({ landmarks: landmarks().map((each) => ({ ...each, done: 9 })) })
  const page = (now: GameState, level?: 2) => words(<HoldingSheet holding={holding({ level, ways: [{ cost: 90, adds: 10, risk: 0 }] })} state={now} me={me} busy={false} onClose={() => {}} onImprove={() => {}} onSell={() => {}} />)
  expect(page(all)).toContain('finished on your next payday, thanks to the Tram.')
  expect(page(table())).toContain('finished on your second payday from now.')
  expect(page(all, 2)).toContain('Half price, thanks to the Workshop.')
  expect(page(all)).not.toContain('Workshop')
})

it('confirms what was paid for, and tells of what others finished', () => {
  const now = table({ happenings: [{ seq: 1, kind: 'part-bought', playerId: 'me', ref: 'tram', shot: 3 }, { seq: 2, kind: 'landmark-done', playerId: 'bea', ref: 'ferry', shot: 3 }] })
  expect(builtNews(now, 'me', 5)).toBe('You have paid for a part of the Tram. That is 5 points, for good.')
  expect(openedByOthers(now, 'bea')).toEqual([])
  expect(openedWords(now, openedByOthers(now, 'me')[0])).toBe('Bea paid for the last part of the Ferry. From now on, for everybody: visiting a place costs half.')
})

it('explains the quarters, the last money and landmarks in the help', () => {
  const page = words(<HowToPlay onClose={() => {}} />)
  for (const part of ['The four quarters', 'Your last money', 'Landmarks', 'Every £10 counts as £1 a payday']) expect(page).toContain(part)
})
