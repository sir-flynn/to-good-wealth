import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Player } from '../../net/protocol'
import { choicesOf } from '../logic/gifts'
import { gift, ground } from '../logic/testLife'
import { player, state } from '../logic/testState'
import { GiftChoice } from './GiftChoice'
import { SendGift } from './SendGift'

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const bea = player({ id: 'bea', name: 'Bea', ring: 'outer' })
const out = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 900_000, ...patch })

describe('a gift', () => {
  const page = (me: Player, patch = {}) => words(<GiftChoice gift={gift(patch)} state={state([me, bea])} me={me} act={() => {}} busy={false} />)

  it('says what it is, what it does and that it may be sent back', () => {
    const place = { id: 'x', name: 'Lake Como', category: 'hotel' as const, lat: 0, lng: 0 }
    expect(page(out())).toContain('A very large swan. It stands in your garden')
    expect(page(out(), { kind: 'weekend', place })).toContain('A weekend at Lake Como. It brings a stamp')
    expect(page(out())).toContain('Send it back. Free.')
  })
  it('says what keeping it gives up, before the choice', () => {
    const page1 = page(out({ grounds: [ground(), ground({ id: 'w2', byId: 'ada', kind: 'stay' })] }))
    expect(page1).toContain('You could take Bea to court over cheap building work next door. Keep this, and that is forgiven.')
    expect(page(out())).not.toContain('forgiven')
  })
})

describe('sending one', () => {
  const page = (me: Player, to = bea) => words(<SendGift state={state([me, to])} me={me} to={to} />)

  it('is offered only for whoever the server names', () => {
    expect(page(out())).toBe('')
    expect(page(out({ giving: [{ toId: 'ada', kind: 'garden', cost: 5000 }] }))).toBe('')
    expect(page(out({ giving: [{ toId: 'bea', kind: 'garden', cost: 5000 }] }))).toBe('Send Bea a present')
  })
  it('says what became of the last one', () => {
    const sent = (answered?: 'kept' | 'returned') => page(out(), { ...bea, gifts: [gift({ fromId: 'me', answered })] })
    expect(sent()).toBe('You sent a very large swan. Bea has yet to open it.')
    expect(sent('kept')).toBe('Bea kept what you sent: a very large swan.')
    expect(sent('returned')).toBe('Bea sent back a very large swan.')
  })
  it('offers weekends only where they have not been', () => {
    const me = out({ stamps: [{ name: 'Como', placeId: 'como' }, { name: 'Rome', placeId: 'rome' }, { name: 'Gave back' }] })
    expect(choicesOf('weekend', me, { ...bea, stamps: [{ name: 'Rome', placeId: 'rome' }] })).toEqual([{ id: 'como', name: 'Como' }])
    expect(choicesOf('garden', me, bea).length).toBeGreaterThan(3)
  })
})
