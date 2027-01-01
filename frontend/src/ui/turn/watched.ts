import { money } from '../../net/money'
import type { Card, CardKind, GameState } from '../../net/protocol'
import { aboutThem } from '../logic/aboutThem'
import { spinNews } from '../logic/casino'
import { signed } from '../logic/fame'
import { letterCame } from '../letter/came'
import { isSealed } from '../logic/cardMoney'
import { formOf } from '../logic/formOf'
import { lost, outcome as offerNews } from '../logic/haggling'
import { savedBy } from '../logic/legacy'
import { choseWords, mendingOf } from '../logic/mending'
import { rowChoice, whoseRow } from '../logic/rows'
import type { PublicPlayer } from '../table/public'

/** What whoever looks on is told of somebody else's card. */
export interface Watched {
  title: string
  /** What is going on, in one sentence. */
  words: string
  /** The one figure that it is about. */
  figure?: { value: string; what: string }
  /** What came of it. */
  came?: string
  /** Not even what kind of card it is. */
  sealed?: boolean
}

type Telling = (card: Card, name: string, state: GameState) => Omit<Watched, 'title'>

const now = ({ cost = 0 }: Card, what = 'to pay now') => (cost > 0 ? { figure: { value: money(cost), what } } : {})

const deal: Telling = (card, name) => ({
  words: `${name} is looking at a deal.`, ...now(card, card.taken ? 'paid' : undefined),
  came: card.taken ? `${name} bought it.` : lost(card) ? 'Somebody else got it.' : offerNews(card) ?? undefined,
})
const bill: Telling = (card, name, { legacy }) => ({ words: `This came to ${name}.`, ...now(card, 'paid'), came: card.saved && legacy ? savedBy(legacy, card.saved, name) : undefined })
const trouble: Telling = (card, name) => { // what each way would cost is on the answers, which are nobody else's to weigh
  const mending = mendingOf(card)
  return { words: `This is for ${name} to settle.`, came: mending?.outcome && choseWords(mending, name) }
}
const question: Telling = ({ publicity }, name) => {
  const { outcome, answers = [], problem } = publicity ?? {}
  const said = outcome && answers[outcome.chosen]
  return {
    words: problem ? aboutThem(`It came to you because ${problem.why}.`, name) : `${name} was asked about this.`,
    came: outcome && `${said ? `${name} chose: ${said.charAt(0).toLowerCase()}${said.slice(1)}` : `${name} said nothing`}.${outcome.change ? ` Reputation ${signed(outcome.change)}.` : ''}`,
  }
}
const outing: Telling = (card, name) => ({ words: `${name} has just landed here.`, ...now(card, 'to go'), came: card.taken ? `${name} went, and has a stamp for it.` : undefined })

const SEALED: Omit<Watched, 'title'> = { words: '', sealed: true }

const TOLD: Record<CardKind, Telling> = {
  property: deal,
  business: deal,
  shares: (card, name) => ({ words: `${name} can buy these shares, and whoever holds some can sell.`, ...(card.price ? { figure: { value: money(card.price), what: 'a share' } } : {}), came: card.taken ? `${name} bought some.` : undefined }),
  market: () => ({ words: 'Somebody wants to buy, from anybody who has what they are after.' }),
  splurge: outing,
  visit: outing,
  venture: (card, name, { players }) => {
    const owner = players.find(({ id }) => id === card.ownerId)
    return owner
      ? { words: `${name} is staying here, and ${owner.name} has the stake in it.`, ...now(card, 'for the stay') }
      : { words: `${name} has just landed here.`, ...now(card, 'for a stake'), came: card.taken ? `${name} bought a stake.` : undefined }
  },
  giving: (card, name) => ({ words: `${name} can give something back.`, ...now(card, 'to give'), came: card.taken ? `${name} gave it.` : undefined }),
  company: (card, name) => ({ words: `This is about something ${name} runs.`, came: card.taken ? (card.effect === 'float' ? `${name} took a business of theirs to the stock market.` : `${name} made a business of theirs bigger.`) : undefined }),
  bill,
  baby: bill,
  redundancy: bill,
  payday: (_, name) => ({ words: `${name} has been paid.` }),
  dream: (card, name) => ({ words: `${name} has come to this dream.`, came: card.taken ? `${name} won their dream.` : undefined }),
  approach: (card, name) => ({ words: `A stranger has an offer for ${name}.`, ...now(card, 'to put in'), came: card.approach?.reveal ? (card.taken ? `${name} put the money in.` : `${name} turned it down.`) : undefined }),
  residency: (card, name) => ({ words: `${name} could live here for a while.`, ...now(card, 'a month'), came: card.taken ? `${name} has moved in.` : undefined }),
  meeting: (card, name) => ({ words: `${name} has met somebody.`, came: card.taken ? `${name} is seeing them again.` : undefined }),
  publicity: question,
  letter: question,
  problem: question,
  craze: ({ craze }, name) => ({
    words: `${name} is famous for a while, and has to choose what to do with it.`,
    came: craze?.outcome && (craze.outcome.doubled ? `${name} has twice as long now.` : craze.outcome.spoiled || craze.outcome.chosen < 0 ? 'It ends here.' : `${name} has as long as before.`),
  }),
  tax: (card, name) => ({ words: `Somebody has an idea about tax for ${name}.`, came: card.tax?.outcome && choseWords(card.tax, name) }), // the rules have the table see them say yes
  caller: () => SEALED,
  sealed: () => SEALED,
  hobby: trouble,
  favour: trouble,
  repair: trouble,
  car: trouble,
  row: ({ row }, name, state) => ({ words: row ? whoseRow(row, name, state.row) : `This is for ${name} to settle.`, came: row?.outcome && rowChoice(row, name) }),
  casino: ({ casino }, name) => ({ words: `${name} is at the tables.`, came: casino?.last && spinNews(casino.last, name) }),
  last: (_, name) => ({ words: `That was the last turn ${name} has. They are choosing what becomes of everything they built.` }),
  backing: () => ({ words: 'Everybody is choosing which quarter their last money stands behind.' }),
}

/** A title that speaks to its player. */
const QUOTED = /\byour?\b/i

/** Kinds that only say what has happened already. */
const TELLS = new Set(['bill', 'payday', 'report'])

/** Whether its player still has a choice to make. Of what is private not even this is told, as it would tell one letter from another. */
export const isOpen = (card: Card, state: GameState) =>
  !isSealed(card) && !TELLS.has(formOf(card, state)) &&
  !(card.taken || lost(card) || card.publicity?.outcome || card.craze?.outcome || card.row?.outcome || card.approach?.reveal || card.casino?.lesson || mendingOf(card)?.outcome)

/** From a list of what may be told, kind by kind: a card's own words, its advice and what somebody else thinks of it stay with its player. */
export function watchedCard(card: Card, them: PublicPlayer, state: GameState): Watched {
  const { name } = them
  if (card.from) return { title: 'A letter', words: letterCame(name), sealed: true } // whoever it is really from
  const told = isSealed(card) ? SEALED : TOLD[card.kind](card, name, state)
  if (told.sealed) return { title: 'Something private', words: `This is between ${name} and whoever came to see them.`, sealed: true }
  const roll = state.lastRoll?.playerId === them.id ? state.lastRoll : null
  const broke = roll?.freshStart ? `${name} ran out of money, and makes a fresh start.` : undefined
  return { ...told, title: card.kind === 'meeting' ? 'Somebody new' : QUOTED.test(card.title) ? `“${card.title}”` : card.title, came: broke ?? told.came }
}
