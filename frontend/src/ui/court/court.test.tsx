import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { ground, heard, suit } from '../logic/testLife'
import { player, state } from '../logic/testState'
import { ActionPanel } from '../turn/ActionPanel'
import { CourtRecord } from './CourtRecord'
import { GroundsChoice } from './GroundsChoice'
import { SuitChoice } from './SuitChoice'
import { Cards } from '../table/stages/dealt'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(Cards.fetch) // which a game does as it opens

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim()
const idle = { act: () => {}, busy: false }
const out = (patch: Partial<Player> = {}) => player({ ring: 'outer', cash: 900_000, ...patch })
const bea = out({ id: 'bea', name: 'Bea' })
const now = (me: Player, patch: Partial<GameState> = {}, other = bea) => state([me, other], { phase: 'roll', ...patch })
const panel = (game: GameState) => words(<ActionPanel state={game} me={game.players[0]} moving={false} />)

/** A page rendered to a string sees only what a store began with. */
const keep = (mine: Mine | null) => Object.assign(useGame.getInitialState(), { mine })
afterEach(() => { keep(null) })

describe('a case to answer', () => {
  const page = (me: Player, other = bea) => words(<SuitChoice suit={suit()} state={now(me, {}, other)} me={me} {...idle} />)

  it('says who, over what, and what each answer costs and risks', () => {
    const read = page(out())
    for (const part of [
      'You had building work done on the cheap, and Bea next door lost money by it. It cost Bea £50,000',
      'Settle. Pay Bea £75,000. It ends today, and your name is untouched.',
      'Say sorry and pay for the harm. Pay Bea £50,000. It ends today, and your name slips a little.',
      'Fight it in court. Pay £12,500 now. Win: you get it back, and your name goes up. Lose: pay £162,500 more, and it goes down.',
    ]) expect(read).toContain(part)
  })
  it('shows what this player kept, and only that there is something the other kept', () => {
    expect(page(out())).not.toContain('Only you know')
    keep({ evidence: { w1: 'A letter gave warning in March.', other: 'Nothing to do with this.' } })
    expect(page(out())).toContain('Only you know A letter gave warning in March. Only Bea knows Something you will not see until the hearing.')
    expect(page(out())).not.toContain('Nothing to do with this')
  })
  it('never puts an answer out of reach, and says where the rest would come from', () => {
    const me = out({ cash: 20_000 })
    expect(renderToStaticMarkup(<SuitChoice suit={suit()} state={now(me)} me={me} {...idle} />)).not.toContain('aria-disabled')
    expect(page(me)).toContain('You have £20,000. Anything you cannot pay today comes out of your next payday.')
    expect(page(out())).not.toContain('next payday')
  })
  it('says whom a witness would speak for, unless two cancel out', () => {
    const named = (name: 'doubted' | 'known' | 'trusted') => ({ standing: { name, lines: [] } })
    expect(page(out(named('trusted')))).toContain('A witness will speak for you.')
    expect(page(out(), { ...bea, ...named('trusted') })).toContain('A witness will speak for Bea.')
    expect(page(out(named('trusted')), { ...bea, ...named('trusted') })).not.toContain('witness')
  })
  it('comes before the dice', () => {
    const me = out()
    const sued = now(me, { suits: [suit()] })
    expect(panel(sued)).toContain('Before you roll, you have a case to answer: Bea is taking you to court Over cheap building work next door.')
    expect(panel(sued)).toContain('Answer the case first. Then you can roll.')
    expect(panel(now(me))).not.toContain('Answer the case first')
  })
})

describe('grounds to sue', () => {
  const page = (patch: Parameters<typeof ground>[0], me = out()) => words(<GroundsChoice ground={ground(patch)} onWait={() => {}} state={now(me)} me={me} {...idle} />)

  it('says what happened, what follows, and what suing could bring or cost', () => {
    for (const part of [
      'your guests got the dust. It cost you £50,000.',
      'Bea can settle, say sorry and pay, or fight.',
      'Sue Bea. Pay £12,500 now, which you get back unless you lose. Win in court: £162,500. Lose: pay £12,500 more, and your name goes down.',
      'Let it go. Free',
      'Decide later. You have 2 more turns after this one.',
    ]) expect(page({})).toContain(part)
    expect(page({ left: 1 })).toContain('If you roll without deciding, the chance has gone.')
  })
  it('asks for no money from somebody of whom the court has had its most', () => {
    expect(page({ fee: 0, lose: 0 })).toContain('Sue Bea. Free, because the court has had all it may take from you. Win in court: £162,500. Lose: nothing more to pay, but your name goes down.')
  })
  it('names what is missing when the fee is out of reach', () => {
    expect(page({}, out({ cash: 10_000 }))).toContain('£2,500 short')
  })
  it('asks nothing while they have to wait', () => {
    expect(panel(now(out({ grounds: [ground()] })))).toContain('Take Bea to court?')
    expect(panel(now(out({ grounds: [ground({ waits: true })] })))).not.toContain('Take Bea to court?')
  })
})

describe('how a case ended', () => {
  const over = suit({ phase: 'over', outcome: heard })

  it('is told to each side in their own words', () => {
    const mine = panel(now(out(), { suits: [over] }))
    expect(mine).toContain('You lost in court to Bea, over cheap building work next door.')
    expect(mine).toContain('You pay Bea £162,500. Your name goes down by 3.')
    const theirs = words(<ActionPanel state={{ ...now(out(), { suits: [over] }), turnId: 'bea' }} me={bea} moving={false} />)
    expect(theirs).toContain('You won in court against Marlowe')
    expect(theirs).toContain('Marlowe pays you £162,500. Your name goes up by 2.')
  })
  it('gives money back to somebody who was sued and won', () => {
    const won = suit({ phase: 'over', outcome: { ...heard, result: 'lost', paid: -25_000, changes: [{ playerId: 'me', change: 3 }] } })
    expect(panel(now(out(), { suits: [won] }))).toContain('Bea pays you £25,000. Your name goes up by 3.')
  })
  it('keeps every fact, whom it helped and the chance in the record', () => {
    const me = out({ grounds: [ground({ id: 'w2', waits: true })] })
    const page = words(<CourtRecord state={now(me, { suits: [over, suit({ id: 'w3', phase: 'fighting' })] })} me={me} />)
    for (const part of [
      'your time to decide has stopped', 'Bea against you', "It is decided at the start of Bea's next turn.", 'You lost in court to Bea',
      'Only Bea knew. It helped Bea.', 'Only you knew. It helped you. A letter gave warning in March.', 'On these facts you had 35 chances in 100.',
    ]) expect(page).toContain(part)
  })
  it('survives whoever it was with having left, and says nothing of other people\'s cases', () => {
    const me = out()
    expect(words(<CourtRecord state={state([me], { suits: [over] })} me={me} />)).toContain('You lost in court to Somebody who has left')
    expect(panel(now(me, { suits: [{ ...over, toId: 'ada' }] }))).not.toContain('court')
  })
})
