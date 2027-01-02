import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Card, GameState, Player } from '../net/protocol'
import { OnTable } from './table/stages/testCard'
import { card, holding, player, score, stamps, state } from './logic/testState'
import { REAL_PLACES } from './help/content'
import { ReputationStory } from './fame/ReputationStory'
import { HowToPlay } from './help/HowToPlay'
import { WinScreen } from './over/WinScreen'
import { InterestRates } from './rates/InterestRates'
import { StayChoice } from './residency/StayChoice'
import { Noticed } from './romance/Noticed'
import { PartnerChoice } from './romance/PartnerChoice'
import { TheMove } from './turn/testMove'
import { announcement } from './logic/announcement'
import { missedKey, stayKey, useSettled } from './turn/settled'
import { Cards } from './table/stages/dealt'
import { onTop, slipsFor } from './logic/slips'
import { Welcome } from './turn/First'

// The layouts ask the browser about its window as soon as they load.
vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

beforeAll(async () => { await Promise.all([Cards.fetch(), Welcome.fetch()]) }) // which a game does as it opens

const bea = player({ id: 'bea', name: 'Bea', ring: 'outer', cash: 90_000 })
const me = player()
const idle = { act: () => {}, busy: false }

/** Renders with something already read or decided. A page rendered to a string sees only what a store began with. */
function having(settled: Partial<ReturnType<typeof useSettled.getState>>, render: () => string) {
  const begun = useSettled.getInitialState()
  const before = { ...begun }
  Object.assign(begun, settled)
  try { return render() } finally { Object.assign(begun, before) }
}

/** The words on the page, without the markup. */
const read = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

describe('the win screen', () => {
  const winner = { name: 'Bea', dreamId: 'starbonne', stamps: stamps(8) }
  const won = (players: Player[], patch: Partial<GameState> = {}) =>
    read(<WinScreen state={state(players, { phase: 'over', winnerId: 'bea', winner, ...patch })} myId="me" />)
  const scores = [score('bea', 'Bea', { freedom: 10, dream: 20, kept: 35, reputation: 15, comebacks: 5, total: 85 }), score('me', 'Marlowe', { freedom: 10, reputation: -5, total: 5 })]
  const result = { winnerIds: ['bea'], scores, decided: 'kept' as const, loose: [], epilogues: [], places: [{ playerId: 'bea', place: 1, by: 'kept' as const }, { playerId: 'me', place: 2, by: 'freedom' as const }] }

  it('names the winner and lists everyone', () => {
    const page = won([me, bea], { scores, result })
    expect(page).toContain('Bea wins')
    expect(page).toContain('Marlowe (you)')
    expect(page).toContain('Play again together')
  })
  it('stays useful once the winner has left', () => {
    const page = won([me], { scores, result })
    expect(page).toContain('Bea wins')
    expect(page).toContain('Bea 85 points')
    expect(page).toContain('The winner has left the table.')
    expect(page).toContain('Marlowe')
    expect(page).toContain('Play again together')
    expect(page).toContain('Leave')
  })
  it('says where everybody\'s points came from', () => {
    const page = won([me, bea], { scores, result, winner: { ...winner, points: 85 } })
    const [bea85, mine] = ['Freedom 10 Dream 20 Comebacks 5 Business and property 35 Name 15', 'Freedom 10 Name -5']
    for (const words of ['Bea wins with 85 points', bea85, mine, 'Marlowe (you) 5']) expect(page).toContain(words)
    expect(page.indexOf(bea85)).toBeLessThan(page.indexOf(mine))
  })
  it('survives knowing nothing about the winner, or the host', () => {
    const page = won([me], { winner: null, hostId: 'gone' })
    expect(page).toContain('Play again together')
    expect(page).toContain('Leave')
  })
})

describe('the current move', () => {
  const panel = (now: GameState, moving = false) => read(<TheMove state={now} me={me} moving={moving} />)
  const lastRoll = { seq: 1, playerId: 'me', dice: [4], ring: 'inner' as const, from: 0, to: 4 }

  it('keeps the result back until the dice have landed', () => {
    const page = panel(state([me], { lastRoll, card: card({ title: 'A bill' }) }), true)
    expect(page).toContain('Rolling')
    expect(page).not.toMatch(/rolled 4|A bill/)
  })
  it('says who everybody is waiting for, and never me', () => {
    const theirs = { turnId: 'bea', waiting: ['bea'], card: card({ title: 'A bill' }) }
    expect(panel(state([me, bea], theirs))).toContain('Waiting for Bea')
    expect(panel(state([me, bea], { phase: 'roll', turnId: 'bea' }))).toContain('Waiting for Bea')
    expect(panel(state([me, bea], { card: card({ title: 'A bill' }) }))).not.toContain('Waiting for')
  })
  it('copes with the player whose turn it is having gone', () => {
    expect(panel(state([me], { phase: 'roll', turnId: 'gone' }))).toBeTruthy()
  })
  it('brings a quote for cover before the roll', () => {
    const quote = { plan: 'p', name: 'The Full House', about: '', print: '', for: 'a repair at home', premium: 45, months: 6, excess: 100, limit: 620, loss: 720, typical: 330, claims: 50, customers: 100 }
    const quoted = player({ insurance: { quote, policies: [], past: [] } })
    const page = read(<TheMove state={state([quoted], { phase: 'roll' })} me={quoted} />)
    expect(page).toContain('Before you roll, you can settle: Insurance offer: The Full House £45 a month cover, until you roll.')
  })
  it('offers a choice of dice for this turn alone', () => {
    const giver = player({ boostTurns: 1 })
    const page = read(<TheMove state={state([giver], { phase: 'roll' })} me={giver} />)
    expect(page).toContain('Choose how many to roll.')
    expect(page).not.toContain('more turn')
  })
  it('welcomes a player to The Good Life on that turn only', () => {
    const out = player({ ring: 'outer', escapedTurn: 7, outerIncome: 400_000 })
    const page = (turnNo: number) => read(<TheMove state={state([out], { phase: 'roll', turnNo })} me={out} />)
    expect(page(7)).toMatch(/Welcome to The Good Life.*Each payday.*£400,000/)
    expect(page(8)).toContain('Roll the dice')
    expect(page(8)).not.toContain('Welcome')
  })
})

describe('coming back after dropping out', () => {
  const missed = { turns: 2, offers: ['Wobbly Shelf Co', 'A flat'], before: 12_000, after: 9400 }
  const panel = (who: Player, patch: Partial<GameState> = {}, others = [bea]) =>
    read(<TheMove state={state([who, ...others], { phase: 'roll', ...patch })} me={who} />)

  it('says what was done for a player while they were away', () => {
    const page = panel(player({ missed }))
    for (const words of ['While you were away', '2 turns were taken for you. 2 offers were turned down for you: Wobbly Shelf Co and A flat. Your cash went from £12,000 to £9,400.']) expect(page).toContain(words)
    expect(panel(player({ missed: { ...missed, turns: 0, offers: [] } }))).not.toContain('While you were away')
  })
  it('keeps that below a card, and drops it once it has been read', () => {
    const page = panel(player({ missed }), { phase: 'card', card: card({ title: 'A shed', cost: 4000 }) })
    expect(page.indexOf('£4,000')).toBeGreaterThan(-1)
    expect(page.indexOf('£4,000')).toBeLessThan(page.indexOf('While you were away'))
    expect(having({ missed: missedKey(state([]), missed) }, () => panel(player({ missed })))).not.toContain('While you were away')
    expect(having({ missed: missedKey(state([]), { ...missed, turns: 1 }) }, () => panel(player({ missed })))).toContain('While you were away')
  })
  it('names whoever has dropped among several being waited for', () => {
    const gone = { ...bea, connected: false }
    const ada = player({ id: 'ada', name: 'Ada' })
    const page = (others: Player[]) => panel(player(), { phase: 'card', turnId: 'bea', waiting: ['bea', 'ada'], card: card({}) }, others)
    expect(page([gone, ada])).toContain('Waiting for Bea and Ada. Bea has lost their connection.')
    expect(page([gone, { ...ada, connected: false }])).toContain('Bea and Ada have lost their connections.')
    expect(page([bea, ada])).toMatch(/Waiting for Bea and Ada $/)
  })
  it('tells the others how long they are waiting for somebody who has dropped, then that they are played for', () => {
    const gone = { ...bea, connected: false }
    const wait = (seconds: number, patch: Partial<Player> = {}) => panel(player(), { turnId: 'bea', deadline: Date.now() + seconds * 1000 }, [{ ...gone, ...patch }])
    expect(wait(140)).toMatch(/Bea has lost their connection. Playing on without them in 1[34]\ds/)
    expect(wait(2, { playedFor: true })).toMatch(/Playing for Bea until they are back $/)
    expect(wait(140)).not.toContain('about to roll')
    expect(wait(140, { connected: true })).toContain('Waiting for Bea')
  })
  it('tells the others that somebody who sits still is played for, with nothing counting down', () => {
    const page = panel(player(), { turnId: 'bea' }, [{ ...bea, still: true }])
    expect(page).toMatch(/Bea has gone quiet. Playing for them until they are back $/)
    expect(page).not.toContain('about to roll')
  })
  it('tells somebody who sat still what is happening, and what they missed only once they are back', () => {
    const quiet = panel(player({ still: true, missed }))
    for (const words of ['You went quiet, so we are playing for you.', 'I am here']) expect(quiet).toContain(words)
    expect(quiet).not.toContain('While you were away')
    expect(panel(player({ missed }))).toContain('While you were away')
    expect(panel(player({ missed }))).not.toContain('You went quiet')
  })
})

describe('extra dice', () => {
  const giver = player({ id: 'bea', name: 'Bea', boostTurns: 1 })
  const page = (who: Player, myself: Player) => read(<TheMove state={state([giver, me], { phase: 'roll', turnId: who.id })} me={myself} />)

  it('say where they came from, to everybody', () => {
    for (const reader of [giver, me]) expect(page(giver, reader)).toContain('Extra dice this turn, for giving to a good cause.')
    expect(page(giver, giver)).toMatch(/^ *Extra dice/) // first, so that no other advice can push it out of sight
  })
})

describe('the reputation page', () => {
  it('says how bad an answer must be before a gift is used', () => {
    const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: '', since: 1, past: [] }
    const page = read(<ReputationStory fame={fame} goodwill={2} />)
    expect(page).toContain('one answer that would lose 4 points or more')
    expect(page).toContain('Gifts still to be remembered: 2.')
  })
})

describe('how to play', () => {
  const page = read(<HowToPlay onClose={() => {}} />)

  it('opens with how to win, and leaves the rest folded', () => {
    expect(page.indexOf('the most points wins')).toBeLessThan(page.indexOf('Leaving The Grind'))
    expect(renderToStaticMarkup(<HowToPlay onClose={() => {}} />)).not.toContain('<details open')
  })
  it('says that the real places have nothing to do with it', () => {
    expect(page).toContain(REAL_PLACES)
  })
})

describe('interest rates', () => {
  const forecast = { title: 'Queues out of the door', body: 'Busy.', prices: 6, jobs: 9, tone: 1 as const }
  const rates = { base: 40, fix: 45, offer: true, decisionIn: 2, dealsIn: 12, forecast, last: null }
  const owner = player({ rate: 40, loans: [{ id: 'home', name: 'Mortgage', balance: 88_000, payment: 440 }] })
  const show = (patch: Partial<typeof rates> = {}, who = owner, canBank = true) =>
    read(<InterestRates rates={{ ...rates, ...patch }} me={who} canBank={canBank} {...idle} />)

  it('offers a fixed deal with both prices, on your own turn', () => {
    for (const words of ['Fix at 4.5% for £476 a month', '£440', '£513', 'queues out of the door']) expect(show()).toContain(words)
    expect(show({}, owner, false)).not.toMatch(/Fix at|Do nothing/)
  })
  it('say what a change does to the player before anything else about the turn', () => {
    const last = { id: 'd', from: 30, to: 40, title: '', body: '' }
    const game = state([owner], { phase: 'roll', rates: { ...rates, offer: false, decisionIn: 4, last } })
    expect(read(<TheMove state={game} me={owner} />)).toMatch(/Your payments go up £\d+ a month. The bank's rate went up to 4%./)
    expect(onTop(slipsFor(game, owner, null).book)?.slip.key).toBe('rates')
  })
  it('has nothing to sell once deals have closed, or to someone who owes nothing', () => {
    expect(show({ offer: false })).toContain('Next fixed deals In 12 rounds')
    expect(show({}, player())).not.toContain('Fix at')
  })
  it('comes up at the start of a turn only while there is a deal to take', () => {
    const turn = (offer: boolean) => read(<TheMove state={state([owner], { phase: 'roll', rates: { ...rates, offer } })} me={owner} />)
    expect(turn(true)).toContain('Fix your rate?')
    expect(turn(false)).not.toContain('Fix your rate?')
  })
})

describe('cards', () => {
  const show = (shown: Card, who = me, patch: Partial<GameState> = {}) =>
    read(<OnTable card={shown} state={state([who], { card: shown, ...patch })} me={who} {...idle} />)

  it('a buyer says what they want', () => {
    expect(show(card({ kind: 'market', class: 'flat', mult: 135 }))).toContain('135% of what it is worth. Wants: flats')
  })
  it('a bad deal says what goes into it and what it is worth', () => {
    const shown = show(card({ kind: 'property', class: 'flat', price: 110_000, worth: 90_000, cost: 6000, mortgage: 104_000, cashflow: -90, month: { in: [{ name: 'Rent', amount: 700 }], out: [{ name: 'Mortgage', amount: 520 }, { name: 'Service charge', amount: 270 }] } }))
    for (const words of ['In each month Rent £700', 'Out each month Mortgage £520 Service charge £270', 'Similar ones sell for', '£90,000']) expect(shown).toContain(words)
  })
  it('a seller still open to offers leaves the asking price one press away', () => {
    const forSale = card({ kind: 'property', class: 'flat', price: 60_000, cost: 1000, mortgage: 59_000, seller: 'The van is booked.', offers: [57_000, 54_000, 51_000] })
    const shown = show(forSale)
    for (const words of ['The van is booked.', 'Buy it', 'Make an offer', 'Leave it']) expect(shown).toContain(words)
    expect(show({ ...forSale, cost: 5000 })).toMatch(/Borrow £2,000.*Make an offer/)
    const haggle = { asked: 60_000, offered: 51_000, answer: 'gone' as const, reply: 'Goodbye.' }
    const sold = show({ ...forSale, offers: undefined, haggle, floor: 57_000 })
    for (const words of ['Goodbye.', 'You pushed too hard', 'Carry on']) expect(sold).toContain(words)
    expect(sold).not.toMatch(/Buy it|to pay now/)
  })
  it('a stranger\'s offer can be checked first, and never says what it is', () => {
    const approach = { pays: 2700, fee: 100, clues: [{ key: 'deadline' as const, text: 'In the next hour' }] }
    const offer = card({ kind: 'approach', title: 'Biscuit Coin', cost: 1800, approach })
    const asked = show(offer)
    for (const words of ['Decide by', 'In the next hour', 'Check first, £100', 'Put in £1,800', 'Turn it down']) expect(asked).toContain(words)
    expect(asked).not.toMatch(/scam|warning/i)
    const checked = show({ ...offer, approach: { ...approach, check: { clean: false, title: 'Not on the official register', body: '' } } })
    expect(checked).toContain('The check: not on the official register')
    expect(checked).not.toContain('Check first')
    const signs = [{ key: 'deadline' as const, text: 'in the next hour', note: 'There was no clock.' }]
    const settled = { ...offer, taken: true, approach: { ...approach, reveal: { kind: 'scam' as const, title: 'It was a scam', body: '', back: 0, signs } } }
    for (const words of ['You put in £1,800 and lost it', 'It was a scam', 'The warning sign', 'In the next hour.', 'There was no clock', 'Carry on']) expect(show(settled)).toContain(words)
    const watched = read(<OnTable card={settled} state={state([me, bea], { turnId: 'bea', waiting: ['bea'] })} me={me} {...idle} />)
    expect(watched).toContain('Bea put the money in.')
    expect(watched).not.toMatch(/Carry on|scam|In the next hour|lost it/i)
  })
  it('a residency shows the monthly cost, and the way out once a payday has passed', () => {
    const place = { id: 'the-grove', name: 'The Grove', category: 'hotel' as const, lat: 0, lng: 0 }
    const residency = { place, nightly: 400, nights: 4, cost: 1600, fee: 2800, longest: 6, months: [], spent: 0, brought: 0 }
    const offer = show(card({ kind: 'residency', title: 'The Grove', place, cost: 1600, residency }))
    for (const words of ['4 nights at £400', 'Move in, £1,600 a month', 'You pay £1,600 now, and £1,600 again every payday', 'Go home']) expect(offer).toContain(words)
    const turn = (months: { text: string }[]) => {
      const guest = player({ residency: { ...residency, months, spent: 1600 } })
      return read(<TheMove state={state([guest], { phase: 'roll' })} me={guest} />)
    }
    expect(turn([])).toContain('Your first month is paid for.')
    expect(turn([])).not.toContain('check out')
    const months = [{ text: 'Lovely towels.' }]
    expect(turn(months)).toContain('£1,600 a month. Stay on, or leave?')
    const stay = { ...residency, months, spent: 1600 }
    expect(having({ stay: stayKey(state([]), stay) }, () => turn(months))).toContain('Staying on. £1,600 at your next payday.')
    expect(having({ stay: stayKey(state([]), stay) }, () => turn([...months, ...months]))).toContain('Stay on, or leave?')
    const opened = read(<StayChoice stay={{ ...residency, months, spent: 1600 }} onStay={() => {}} {...idle} />)
    for (const words of ['Lovely towels.', 'Stay on, £1,600 at your next payday', 'Leave the hotel, nothing more to pay']) expect(opened).toContain(words)
  })
  it('a brush with the public hides which answer is best, then says how it went', () => {
    const answers = ['Post it now', 'Go to bed']
    const asked = card({ kind: 'publicity', title: 'Twenty to two', body: 'It has a number in it.', publicity: { answers } })
    const page = show(asked)
    for (const words of ['It has a number in it.', ...answers]) expect(page).toContain(words)
    expect(page).not.toMatch(/Carry on|eputation/)
    const outcome = { chosen: 0, change: -10, reputation: 30, text: 'There are rules.', style: 'It alarmed people.', notes: ['People remembered.'], lesson: 'Sleep.' }
    const told = { ...asked, taken: true, publicity: { answers, outcome } }
    expect(show(told)).not.toContain('It has a number in it.')
    for (const words of ['goes down by 10, to 30', 'You chose: post it now', 'There are rules.', 'It alarmed people.', 'People remembered.', 'Sleep.', 'Carry on']) expect(show(told)).toContain(words)
    const watched = read(<OnTable card={told} state={state([me, bea], { turnId: 'bea', waiting: ['bea'] })} me={me} {...idle} />)
    expect(watched).toContain('Bea chose: post it now. Reputation -10.')
    expect(watched).not.toMatch(/There are rules|It alarmed people|People remembered|Sleep\./)
  })
  it('somebody new comes with what you noticed, and a choice at the start of a turn', () => {
    const sam = { name: 'Sam', job: 'vet', status: 'seeing' as const, since: 1, clues: ['Sam mends coats.'], wedding: 1000 }
    const met = show(card({ kind: 'meeting', title: 'Sam, a vet', cashflow: 900, partner: sam }))
    for (const words of ['Sam mends coats.', '£900 came in', 'See them again', 'Leave it there']) expect(met).toContain(words)
    const turn = (patch: Partial<Player>) => {
      const who = player({ partner: sam, style: 'recluse', ...patch })
      return read(<TheMove state={state([who], { phase: 'roll', turnNo: 5 })} me={who} />)
    }
    expect(turn({})).toContain('You are seeing Sam, a vet 1 thing noticed. Marry, part or wait.')
    const opened = read(<PartnerChoice state={state([me], { phase: 'roll' })} me={player({ style: 'recluse' })} partner={sam} {...idle} />)
    for (const words of ['Sam mends coats.', 'Marry Sam, £1,000', 'Part, kindly', 'people would call you a recluse']) expect(opened).toContain(words)
    const wed = turn({ partner: { ...sam, status: 'married', since: 5, truths: ['Sam is steady.'] } })
    expect(wed).toContain('Sam is steady.')
    expect(wed).not.toContain('Marry, part or wait')
  })
  it('what you noticed keeps its place, and the latest is marked', () => {
    const page = read(<Noticed partner={{ name: 'Sam', job: 'vet', status: 'seeing', since: 1, clues: ['Sam mends coats.', 'Sam counts the change.'], wedding: 1000 }} />)
    expect(page).toContain('Sam mends coats. Sam counts the change. New')
  })
  it('a payday belongs to whoever landed on it', () => {
    const met = card({ kind: 'meeting', title: 'Sam, a vet', cashflow: 900 })
    expect(show(met)).toContain('Your payday: £900 came in.')
    const watched = read(<OnTable card={met} state={state([me, bea], { turnId: 'bea', waiting: ['bea'] })} me={me} {...idle} />)
    expect(watched).toContain('Bea has met somebody.')
    expect(watched).not.toMatch(/£900|Sam/)
  })
  it('a card written to one player says whose it is to everybody else', () => {
    const bills = card({ kind: 'bill', title: 'New glasses', body: 'You sat on the old ones.', cost: 175 })
    expect(show(bills)).not.toContain('was told')
    const table = state([me, bea], { turnId: 'bea', waiting: ['bea'], card: bills })
    const watched = read(<OnTable card={bills} state={table} me={me} {...idle} />)
    expect(watched).toContain('This came to Bea. £175 paid')
    expect(watched).not.toContain('You sat on')
    expect(announcement(table, me.id)).toContain('was told: “New glasses”.')
  })
  it('a dream says how the game now ends before anything else', () => {
    const fame = { reputation: 40, style: 'builder' as const, name: 'The builder', about: '', why: 'You bought one thing.', since: 1, past: [] }
    const bought = card({ kind: 'dream', title: 'Starbonne', body: 'A long way up.', cost: 7_000_000, taken: true })
    const closing = { closing: { left: 2 } }
    const page = show(bought, { ...me, fame, dreamTurn: 1 }, closing)
    expect(page).toContain('The last lap.')
    expect(page.indexOf('The last lap.')).toBeLessThan(page.indexOf('A long way up.'))
    const watched = read(<OnTable card={bought} state={state([me, { ...bea, fame, dreamTurn: 1 }], { turnId: 'bea', waiting: ['bea'], ...closing })} me={me} {...idle} />)
    expect(watched).toContain('Bea won their dream.')
  })
  it('several things to sell still leave a way to decline', () => {
    const owner = player({ holdings: [holding(), holding({ id: 'h2' })] })
    expect(show(card({ kind: 'market', class: 'flat', mult: 135 }), owner)).toContain('Keep them')
  })
  it('a buyer after what somebody began with is told to wait, not offered a sale that would be refused', () => {
    const page = show(card({ kind: 'market', class: 'flat', mult: 135 }), player({ holdings: [holding({ tied: true })] }))
    expect(page).toContain('What you began with cannot be sold in the first five rounds.')
    expect(page).not.toMatch(/Keep it|nothing this buyer wants/)
  })
  it('giving is never something to borrow for', () => {
    const page = show(card({ kind: 'giving', cost: 3400, gift: 4250 }))
    expect(page).toContain('You do not have it to spare today, and nobody is counting. Not now')
    expect(page).not.toMatch(/Borrow|short/)
  })
  it('a covered bill says what insurance paid', () => {
    expect(show(card({ kind: 'bill', cost: 650, covered: 550 }))).toContain('Your insurance paid £550 of it, leaving £100.')
  })
  it('a bill explains the loan it forced', () => {
    const lastRoll = { seq: 1, playerId: 'me', dice: [4], ring: 'inner' as const, from: 0, to: 4, borrowed: 3000 }
    expect(show(card({ kind: 'bill', cost: 3200 }), me, { lastRoll })).toContain('You had to borrow £3,000')
  })
})
