import { useState } from 'react'
import type { Card, Craze, CrazeCard, GameState, Mending, Player, RowCard } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { casino } from '../../../src/ui/logic/testLife'
import { card, holding } from '../../../src/ui/logic/testState'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

/** The whole game as it lies over the board, with one of these cards on it. */
function InGame({ tips = false }: { tips?: boolean }) {
  useState(() => {
    setTips(tips)
    useGame.setState({ status: 'open', letters: null })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
    useGuide.setState({ open: false, at: null, asked: false })
  })
  return <Hud />
}

const moment = (name: string, state: GameState, more: Partial<Drawn> = {}, tips?: boolean): Drawn => ({ name: `j ${name}`, state, show: () => <InGame tips={tips} />, ...more })
const grind = (it: Partial<Card>, me: Partial<Player> = {}, more: Partial<GameState> = {}) => evening(me, { phase: 'card', card: card({ id: it.title, ...it }), ...more })
const good = (it: Partial<Card>, me: Partial<Player> = {}, more: Partial<GameState> = {}) => goodLife({ cash: 1_480_000, ...me }, { phase: 'card', card: card({ id: it.title, ...it }), ...more })
/** The same card, when it is somebody else's. */
const theirs = (state: GameState, patch: Partial<Player> = {}): GameState => ({ ...state, turnId: 'rafe', waiting: ['rafe'], players: state.players.map((player) => (player.id === 'rafe' ? { ...player, ...patch, name: 'Maximilian-Alexander' } : player)) })

const fame = (minutes: Craze['minutes'], left: number, more: Partial<Craze> = {}): Craze => ({ name: 'The Plain Bill', caption: '', minutes, left, past: [], ...more })
const ladder: CrazeCard['ladder'] = [
  { minutes: 15, name: '15 minutes', worth: 'nothing yet' }, { minutes: 30, name: '30 minutes', worth: '£1,500 if sold, £150 a month if kept' },
  { minutes: 60, name: 'An hour', worth: '£3,500 if sold, £250 a month if kept' }, { minutes: 120, name: 'For good', worth: '£10,000 if sold, £500 a month if kept, or give it to everybody' },
]
const post: Partial<Card> = {
  kind: 'craze', title: 'The post has arrived',
  body: 'Forty thousand people have posted you a bill. There are two of you, a kitchen table and a kettle, and you can do two hundred a day. Most say there is no hurry, and a good few have enclosed a stamp because it is all they could spare.',
  craze: { step: 2, how: 'One of these doubles the time. The words above say which.', ladder, answers: [{ label: 'Take every one', detail: 'You get £1,000', cash: 1000 }, { label: 'Do what you can, and keep a list', detail: 'You get £250', cash: 250 }, { label: 'Put the price up', detail: 'You get £750', cash: 750 }] },
}
const everywhere: Partial<Card> = {
  kind: 'craze', title: 'You are everywhere this morning',
  body: 'On the bus, somebody could not make sense of a four-page gas bill. You turned over an envelope and wrote: You owe £62. It is for gas. Pay by the ninth. Somebody filmed it. Nine million people have watched it, and your postman would like a photograph.',
  craze: {
    step: 1, ladder, how: 'You have 15 minutes of fame and three turns. Give people something worth staying for and your time doubles. Make it last for good and it is worth £10,000, or £500 a month.',
    answers: [{ label: 'Set it up, so anybody can post you a bill', detail: 'Costs £1,500. Your time doubles', cash: -1500 }, { label: 'Do the sofas: breakfast, lunch and a quiz', detail: 'You get £1,000. Your time stays at 15 minutes', cash: 1000 }, { label: 'Enjoy it, and be home by six', detail: 'It ends here', cash: 0 }],
  },
}
const past = [{ title: '', chose: 'Set it up', doubled: true }, { title: '', chose: 'Keep a list', doubled: true }, { title: '', chose: 'Say no', doubled: true }]
const whose: Partial<Card> = {
  kind: 'craze', title: 'Whose is it now?',
  body: 'Nobody calls it a craze any more. It is just how people expect a bill to look. You played it well. Plenty of people would like to buy it, and one of them has come in person, with a pen.',
  craze: {
    step: 4, how: '', ladder,
    answers: [{ label: 'Keep it', detail: 'A business that pays you £500 a month', cash: 0 }, { label: 'Sell it', detail: 'You get £10,000', cash: 10_000 }, { label: 'Give it to everybody', detail: 'You get a £2,000 grant, a stamp and 5 points. For the rest of the game every bill is halved for everybody, and so is putting a letter right in The Good Life', cash: 2000 }],
  },
}
const doubled: Partial<Card> = { ...post, taken: true, craze: { ...post.craze!, outcome: { chosen: 1, before: 30, minutes: 60, doubled: true, text: 'You answered two hundred, and wrote to everybody else to say when. Eleven thousand wrote back to say that they would wait.', why: 'There were two of you and nobody was in a hurry, so a list cost them nothing. A higher price would have turned away the people it was for.' } } }

const guests = { group: 'guests' as const, name: 'Guests', size: 1, why: 'you own 2 hotels' }
const PAID_TOO = 'If you pay them all, everybody at this table without a dream is paid too. If you leave them waiting, one of them may take you to court.'
const checkIn: Partial<Card> = {
  kind: 'problem', title: 'Nobody can check in',
  body: 'Thieves have locked the computers at your hotels and would like paying. Two hundred small firms supply you, and none of them can send a bill. You were told about the backups last year, on a slide.',
  publicity: { answers: ['Pay every supplier today, by hand', 'Pay the smallest firms first', 'Call it routine, and carry on'], costs: [1_340_000, 670_000, 0], problem: { ...guests, note: PAID_TOO } },
}
/** The longest words there are, with the longest answers, and then some. */
const spring: Partial<Card> = {
  kind: 'problem', title: 'What you said in spring',
  body: "In spring you put your hotels' savings into clever machines, and told the staff that it was wise. The whole market has fallen since. The firm you chose has more orders than ever and no debts, and there was no memo. Your staff own shares in it too, and have stopped eating lunch.",
  publicity: { answers: ['Lend everybody what they are waiting for, and say what you knew', 'Pay what it really costs, and check it is passed on', 'Say that they are a different company'], costs: [123_456_789, 1_340_000, 0], problem: { ...guests, size: 3, group: 'staff', name: 'Staff', why: 'you own 5 businesses, and everybody knows that you can help' } },
}
const outcome = { chosen: 0, change: -10, reputation: 48, paid: 1_340_000, text: 'You said March, you said lunch, and then you lent them the money. When the door opened they paid you back, some of them in cake.', notes: ['Others at the table were paid too: Bartholomew and Marlowe.', 'People remembered what you said about the leaflet.'], because: 'This came to you because you own 2 hotels. It would have been smaller if you had insured a business.', lesson: 'If somebody has built their living round you, you cannot leave it like a shop. Keep a promise they borrowed on, or buy them out of it.' }
const press: Partial<Card> = {
  kind: 'publicity', title: 'Something with your name on it has gone wrong',
  body: 'You are next to a journalist at dinner. They have asked nothing about you all evening. They are writing about a dangerous toy that you were once asked to put money into, and cannot get anybody to speak.',
  publicity: { answers: ['Say it is for them to decide, and you make spreadsheets', 'Agree what may be quoted, then send the results', 'Smile, and turn to the other side'], struck: 2 },
}
const umbrella: Partial<Card> = {
  kind: 'caller', title: 'A man with an umbrella',
  body: 'A man with a beautiful umbrella says that these things are decided over dinner, and that he is often at dinner. He does not say what these things are. He has a figure in mind, written on the back of a card, and would rather that you did not read it aloud.',
  publicity: { answers: ['Pay him', 'Show him out'], costs: [250_000, 0] },
}

const adviser: Mending = { answers: ['Move there', 'Stay where you are'], costs: [180_000, 0] }
const abroad: Partial<Card> = {
  kind: 'tax', title: 'Somewhere else to live', tax: adviser,
  body: 'The Isle of Considerable Discretion would be glad to have you. It has sun, eleven lawyers, and no tax on a business or shares you sell while you live there. Moving, advice and a house come to £180,000, and living there to £60,000 at each payday. Property in Britain is taxed as before. Days spent in Britain are counted, and if you come home within five paydays you pay the tax after all. People do notice who has gone, which takes 6 points off your reputation.',
}
const cold: Partial<Card> = {
  kind: 'repair', title: 'Three cold rooms', holdingId: 'inn', repair: { answers: ['Replace the boiler', 'Let the air out', 'Leave it'], costs: [80_000, 20_000, 0] },
  body: 'Three rooms on one side are cold. Last winter it was one. The boiler shakes when it starts, and the man who services it now stands behind the door.',
}
const inn = { holdings: [holding({ id: 'inn', name: 'A small hotel by the sea', cashflow: 90_000 })] }
const engine: Partial<Card> = {
  kind: 'car', title: 'It is ticking', car: { answers: ['Have the engine mended', 'Turn up the radio'], costs: [1400, 0] },
  body: 'It ticks faster when you go faster. The garage listened on the phone, went quiet, and asked when it last had new oil.',
}
const flying: Partial<Card> = {
  kind: 'hobby', title: 'Flying lessons', hobby: { id: 'flying', join: 165, monthly: 600, all: 3165, kit: 850, gives: 'A chance meeting. If you are single, you meet somebody the next time you land on a payday, and know twice as much about them. If you are not, the two of you are asked along together every week.', answers: ['Join, and borrow the kit', 'Join, and buy it all now', 'Not for me'], costs: [165, 1015, 0] },
  body: 'A trial flight, forty minutes, in something about the size of a wardrobe. The card is telling you the price now, because you will not hear it up there.',
}
const notice: RowCard = {
  rowId: 'row-1', step: 'notice', most: 800_000, more: ['Quorrow has jars to sell too, and would rather that you bought those.'],
  answers: [{ label: 'Make a plainer lock that needs no permit', now: 400_000, if: 0 }, { label: 'Fill a warehouse there first', now: 160_000, if: 400_000 }, { label: 'Carry on as you are', now: 0, if: 800_000 }],
}
const quiet: Partial<Card> = { kind: 'row', title: 'Quiet locks', row: notice, body: 'Large hinges need a permit from Monday. The permit office has a door, a desk and nobody at it until spring. Quorrow says that this has nothing to do with Perrimund.' }
const hinges: Partial<Card> = { kind: 'row', title: 'All your hinges', row: { rowId: 'row-1', step: 'contract', answers: [{ label: 'Sign it', now: -150_000, each: 50_000, if: 0 }, { label: 'No, thank you', now: 0, if: 0 }] }, body: 'Quorrow makes the best hinge in the world. It will sell you every hinge you need at a price nobody else gets, if you buy from nobody else.' }

const clues = [
  { key: 'promise' as const, text: 'guaranteed' }, { key: 'contact' as const, text: 'A call you did not expect' }, { key: 'deadline' as const, text: 'Any time this month' },
  { key: 'payment' as const, text: 'Bank transfer, to the firm' }, { key: 'secrecy' as const, text: 'Keep it between us' },
]
const arcade: Partial<Card> = { kind: 'approach', title: 'The Tuesday Arcade Club', cost: 2900, body: 'Buys tired arcade machines, mends them on Tuesdays and sells them to people with large garages.', approach: { pays: 5220, fee: 170, clues } }
const check = { clean: false, title: 'Not on the official register', body: 'The address belongs to a different business, and nobody there knows the name.' }
const reveal = {
  kind: 'scam' as const, title: 'It was a scam', body: 'The money went in and never went anywhere else. The people behind it are using a new name now.', back: 0,
  signs: clues.map((clue) => ({ ...clue, text: clue.key === 'promise' ? 'Guaranteed' : clue.text, note: 'A fee before you can have your own money is a sign on its own. There is usually another fee after it.' })),
}

const wheel = (patch = {}, body = 'It is an old friend’s idea of a night out. The wheel is honest, the chairs are comfortable, and neither of them minds whether you stay.'): Partial<Card> => ({ kind: 'casino', title: 'An evening at The Reasonable Chance', body, casino: casino(patch) })
const spun = { kind: 'dozen' as const, on: 2, stake: 80_000, ball: 17, won: 240_000 }
const remi = { name: 'Remi', job: 'sound engineer', status: 'seeing' as const, since: 1, wedding: 1000, clues: ['Remi keeps a list of what things cost, and is quietly thrilled when one goes down.', 'Remi was shouted at by a stranger, let them finish, and asked if they were all right.', 'Remi likes a party best from the kitchen, with one other person in it.'] }
const met: Partial<Card> = { kind: 'meeting', title: 'Remi, a sound engineer', cashflow: 2457, partner: remi, body: 'Remi was the only other person at the party standing near the coats. It turned out to be the best room in the house.' }
const allOfIt: Partial<Card> = { kind: 'last', title: 'What becomes of it all?', body: 'That was your last turn. The points are as good as counted, and this changes none of them. It only settles what they will say about you in ten years’ time. What should become of everything you have built?' }

const poor = { cash: 60, dear: { limit: 6000, room: 6000, price: 200, past: [] } }
const broke = { lastRoll: { seq: 1, playerId: 'me', dice: [4], ring: 'inner' as const, from: 0, to: 4, freshStart: { sold: ['A flat'], cleared: 9000, cash: 3500 } } }

/** Everything about people that is dealt: first what was drawn, then the longest words and the least money, and then what the others see of it. */
export const moments: Drawn[] = [
  moment('story', grind(post, { craze: fame(30, 2) })),
  moment('story at the start', grind(everywhere, { craze: fame(15, 3) })),
  moment('story with no money', grind(everywhere, { ...poor, craze: fame(15, 3) })),
  moment('story at the end', grind(whose, { craze: fame(120, 0, { past }) })),
  moment('story that came out', grind(doubled, { craze: fame(60, 1) })),
  moment('problem', good(checkIn)),
  moment('problem at its longest', good(spring)),
  moment('problem answered', good({ ...checkIn, taken: true, publicity: { ...checkIn.publicity!, outcome } })),
  moment('press', good(press)),
  moment('caller', good(umbrella)),
  moment('adviser', good(abroad)),
  moment('something to mend', good(cold, inn)),
  moment('mended', good({ ...cold, taken: true, repair: { ...cold.repair!, outcome: { chosen: 1, result: 'worse', paid: 20_000, text: 'A little air came out. Then it was five rooms.' } } }, inn)),
  moment('car', grind(engine, poor)),
  moment('car that died', grind({ kind: 'car', title: 'It has stopped', cost: 9000, taken: true, body: 'It stopped ticking on the bypass, and then it stopped everything else. A man with a truck took his hat off.' }, { car: { lesson: 'The ticking has stopped. The oil change would have cost £180.' } as Player['car'] })),
  moment('hobby', grind(flying)),
  moment('notice from abroad', good(quiet)),
  moment('contract abroad', good(hinges)),
  moment('stranger', grind(arcade)),
  moment('stranger with no money', grind(arcade, poor), {}, true),
  moment('stranger checked', grind({ ...arcade, approach: { ...arcade.approach!, check } })),
  moment('stranger found out', grind({ ...arcade, taken: true, approach: { ...arcade.approach!, check, reveal } })),
  moment('stranger after a fresh start', grind(arcade, {}, broke)),
  moment('casino', good(wheel())),
  moment('casino with winnings', good(wheel({ spins: 2, table: 160_000, net: 160_000, most: 300_000, last: spun }), {}, { house: 412_000 })),
  moment('casino at the end', good({ ...wheel({ spins: 0, net: -240_000, last: { ...spun, won: 0 }, lesson: 'The same bets lose £6,486 on average. The wheel does not remember tonight, so it will never owe anybody a win.' }), taken: true }, {}, { house: -412_000 })),
  moment('somebody new', grind(met)),
  moment('last choice', good(allOfIt)),
  moment('story of others', theirs(grind(everywhere), { ring: 'inner', craze: fame(15, 3) })),
  moment('problem of others', theirs(good(checkIn))),
  moment('problem of others, answered', theirs(good({ ...checkIn, taken: true, publicity: { ...checkIn.publicity!, outcome } }))),
  moment('stranger of others', theirs(grind(arcade))),
  moment('stranger of others, found out', theirs(grind({ ...arcade, taken: true, approach: { ...arcade.approach!, reveal } }))),
  moment('casino of others', theirs(good(wheel({ spins: 2, net: 160_000, last: spun })))),
  moment('somebody new to others', theirs(grind(met))),
  moment('last choice of others', theirs(good(allOfIt))),
]
