import { describe, expect, it } from 'vitest'
import { player, state } from '../ui/logic/testState'
import { guestAdvice, startAdvice } from './starting'

const host = player()
const bea = player({ id: 'bea', name: 'Bea' })
const cal = player({ id: 'cal', name: 'Cal' })
const advice = (...others: typeof host[]) => startAdvice(state([host, ...others], { phase: 'lobby' }))

describe('starting', () => {
  it('takes two, and says how to come by the other', () => expect(advice()).toEqual({ may: false, alone: true, words: 'A game takes two. Add a bot or send the link.' }))
  it('waits for everybody who is still choosing, by name', () => {
    expect(advice(bea, { ...cal, ready: true })).toEqual({ may: false, words: 'Waiting for Bea to be ready.', without: { name: 'Bea', ids: ['bea'] } })
    expect(advice(bea, cal)).toEqual({ may: false, words: 'Waiting for Bea and Cal to be ready.' })
    expect(advice(bea, cal, { ...bea, id: 'dot', name: 'Dot' }).words).toBe('Waiting for 3 people to be ready.')
  })
  it('lets the host go ahead without them, if that leaves a game', () => {
    expect(advice(bea).without).toBeUndefined()
    expect(advice(bea, cal, player({ id: 'bot', bot: true, ready: true })).without).toEqual({ name: 'them', ids: ['bea', 'cal'] })
  })
  it('never waits for the host to say so, for a bot, or for somebody who has lost their connection', () => {
    expect(advice({ ...bea, bot: true, ready: true })).toEqual({ may: true, words: 'Everybody is ready.' })
    expect(advice({ ...bea, connected: false })).toEqual({ may: true, words: 'Bea is reconnecting. You can start without them.' })
  })
  it('tells everybody else who they are waiting for', () => {
    const told = (me: typeof host, ...others: typeof host[]) => guestAdvice(state([host, me, ...others], { phase: 'lobby' }), me)
    expect(told(bea)).toBe('Marlowe starts the game once everybody is ready.')
    expect(told({ ...bea, ready: true }, cal)).toBe('Waiting for Cal to be ready.')
    expect(told({ ...bea, ready: true }, { ...cal, connected: false })).toBe('Waiting for Marlowe to start the game.')
    const gone = guestAdvice(state([{ ...host, connected: false }, bea], { phase: 'lobby' }), bea)
    expect(gone).toBe("Waiting for Marlowe to reconnect. If they don't, someone else becomes host.")
  })
})
