import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { GameState, Player, Residency, Stamp } from '../../net/protocol'
import { dream, player, stamps, state } from '../logic/testState'
import { placesFor } from '../table/places'
import { OnTable } from '../table/onTable'
import { PlacesContext } from '../table/usePlaces'
import { Passport } from './Passport'
import { markOf } from './Mark'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const SIZES = [[1366, 768], [1366, 650], [1024, 768], [390, 844], [390, 664], [844, 390], [667, 375]] as const
const draw = (me: Player, patch: Partial<GameState> = {}, [width, height]: readonly [number, number] = SIZES[0]) =>
  renderToStaticMarkup(<OnTable value><PlacesContext value={{ width, height, places: placesFor(width, height) }}><Passport state={state([me], { phase: 'roll', ...patch })} me={me} onClose={() => {}} /></PlacesContext></OnTable>).replaceAll('&#x27;', "'")
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.:])/g, '$1').trim()
const button = (html: string, label: string) => [...html.matchAll(/<button([^>]*)>(.*?)<\/button>/g)].find(([, , inside]) => inside === label)?.[1]
const count = (html: string, part: string) => html.split(part).length - 1

const needs = { dreams: [{ ...dream, name: 'The cabin on the lake', stamps: 12 }] }
const outer = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 900_000, ...patch })
const stay = (patch: Partial<Residency> = {}): Residency => ({ place: { id: 'h', name: 'Corinthia London', category: 'hotel' } as Residency['place'], nightly: 1, nights: 30, cost: 36_000, longest: 6, months: [], spent: 36_000, brought: 0, ...patch })

describe('the stamps in a passport', () => {
  it.each(SIZES)('shows every one that is there and a frame for every one to go, at %i by %i', (...size) => {
    for (const got of [0, 1, 5, 6, 7, 9, 11, 12, 20]) {
      const html = draw(outer({ stamps: stamps(got) }), needs, size)
      expect(count(html, 'data-ink=')).toBe(got)
      expect(new Set(html.match(/Place \d+/g) ?? []).size).toBe(got)
      expect(count(html, 'class="_empty')).toBe(Math.max(0, 12 - got))
      expect(words(html)).toContain(got < 12 ? `${12 - got} to go` : 'None to go')
    }
  })
  it('has no figure of nought', () => {
    const read = words(draw(outer(), needs))
    expect(read).toContain('No stamps yet The cabin on the lake needs 12 stamps.')
    expect(read).not.toContain('0 of')
  })
  it('says what else is missing once they are all there, and only in The Good Life', () => {
    expect(words(draw(outer({ stamps: stamps(12) }), needs))).toContain('The cabin on the lake needs 12 stamps, and you have them. You still need £6,100,000 in cash.')
    const inner = words(draw(player({ stamps: stamps(12) }), needs))
    expect(inner).not.toContain('in cash')
    expect(inner).toContain('They go with you when you leave The Grind.')
  })
  it('asks for no more once the dream is theirs', () => {
    const read = words(draw(outer({ stamps: stamps(3), dreamTurn: 2 }), needs))
    expect(read).toContain('The cabin on the lake is yours, and took 12 stamps.')
    expect(read).not.toContain('of 12')
    expect(read).toContain('None to go')
  })
  it('opens for somebody without a dream', () => {
    expect(words(draw(outer({ stamps: stamps(2), dreamId: '' as never }), needs))).toContain('Your stamps 2')
  })
  it('has a mark for every kind of place, and one for what has none', () => {
    const of = (stamp: Partial<Stamp>) => markOf({ name: '', ...stamp })
    expect(of({ category: 'harbour' })).toBe('anchor')
    expect(of({ name: 'Gave back' })).toBe('jar')
    expect(of({ name: 'First solo' })).toBe('globe')
    expect(of({ name: 'constructor' })).toBe('globe')
  })
})

describe('where they live', () => {
  it('has the hotel, how it goes and the way out', () => {
    const html = draw(outer({ residency: stay({ months: [{ text: 'Rain.', stamp: 'Brocket Hall' }] }) }), needs)
    expect(words(html)).toContain('Corinthia London £36,000 a month')
    expect(words(html)).toContain('You have a stamp for Brocket Hall. So far, over 1 month: £36,000 spent, and 1 stamp to show for it.')
    expect(button(html, 'Check out')).not.toContain('aria-disabled')
  })
  it.each([['on the turn of somebody else', { turnId: 'bea' }], ['once the dice are thrown', { phase: 'card' as const }]])('keeps the way out in view %s, and says when it opens', (_, patch) => {
    const html = draw(outer({ residency: stay() }), { ...needs, ...patch })
    expect(button(html, 'Check out')).toContain('aria-disabled="true"')
    expect(words(html)).toContain('You can check out on your own turn, before you roll.')
  })
  it('counts the days in Britain', () => {
    const taxes = { abroad: { days: 45, limit: 90, left: 6, due: 96_000, year: 3, suite: 45 } } as Player['taxes']
    expect(words(draw(outer({ residency: stay(), taxes }), needs))).toContain('Each payday here uses 45 of your days in Britain.')
  })
  it('remembers the last one', () => {
    expect(words(draw(outer({ pastStay: stay({ ended: 'left', lesson: 'You were there for one person.' }) }), needs))).toContain('No hotel now. You checked out of Corinthia London. You spent £36,000, and got nothing out of it. You were there for one person.')
  })
})
