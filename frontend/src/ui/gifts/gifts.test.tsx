import { isValidElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { choicesOf } from '../logic/gifts'
import { gift, ground } from '../logic/testLife'
import { mount } from '../logic/testMount'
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
  it('never promises a stamp when the end is too near for one', () => {
    const place = { id: 'x', name: 'Lake Como', category: 'hotel' as const, lat: 0, lng: 0 }
    const late = (left: number) => words(<GiftChoice gift={gift({ kind: 'weekend', place })} state={state([out(), bea], { closing: { least: left, most: 14 } })} me={out()} act={() => {}} busy={false} />)
    expect(late(3)).toContain('It brings a stamp')
    expect(late(2)).toContain('too near the end for it to bring a stamp')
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
    const rome = { id: 'rome', name: 'Rome', category: 'hotel' as const, lat: 0, lng: 0 }
    const waiting = (answered?: 'returned') => choicesOf('weekend', me, { ...bea, gifts: [gift({ fromId: 'cy', kind: 'weekend', ornament: undefined, place: rome, answered })] }).map(({ id }) => id)
    expect(waiting()).toEqual(['como'])
    expect(waiting('returned')).toEqual(['como', 'rome'])
    expect(choicesOf('garden', me, bea).length).toBeGreaterThan(3)
  })
})

describe('a double tap', () => {
  afterEach(() => { vi.restoreAllMocks(); useGame.setState(useGame.getInitialState()) })

  /** Every button there is, by what it says. */
  const buttons = (node: ReactNode): Record<string, () => void> => {
    if (Array.isArray(node)) return Object.assign({}, ...node.map(buttons)) as Record<string, () => void>
    if (!isValidElement<{ onClick?: () => void; label?: string; children?: ReactNode }>(node)) return {}
    const { onClick, label, children } = node.props
    return onClick ? { [label ?? words(<>{children}</>)]: onClick } : buttons(children)
  }

  it('on a kind of present sends nothing that was not chosen', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(1000)
    const send = vi.fn()
    useGame.setState({ send, status: 'open' })
    const me = out({ stamps: [{ name: 'Como', placeId: 'como' }], giving: [{ toId: 'bea', kind: 'weekend', cost: 5000 }, { toId: 'bea', kind: 'garden', cost: 5000 }] })
    const props = { state: state([me, bea]), me, to: bea }
    const screen = mount(SendGift)
    const press = (name: string, at: number) => {
      now.mockReturnValue(at)
      const button = buttons(screen.render(props))[name]
      if (!button) throw new Error(`There is no "${name}" to press`)
      button()
    }
    press('Send Bea a present', 1000)
    press('A weekend away', 2000)
    press('Como', 2200)
    press('Something else', 2300)
    expect(send).not.toHaveBeenCalled()
    press('Something else', 3000)
    press('Something for the garden', 3200)
    press('A weekend away', 4000)
    press('Como', 5000)
    expect(send.mock.calls).toEqual([[{ type: 'gift', toId: 'bea', option: 0, ref: 'como' }]])
    screen.unmount()
  })
})
