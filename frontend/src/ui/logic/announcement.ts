import type { Card, GameState } from '../../net/protocol'
import { money } from '../../net/money'
import { cashNeeded } from './cardMoney'
import { cardMoves } from './cardMoves'
import { crazeAnnouncement } from './craze'
import { rolled } from './dice'
import { sellerHindsight, sellerNews } from './haggling'
import { hardshipOf } from './hardship'
import { askedWords, isAskedToPause } from './pause'
import { passedNews } from './passed'
import { named } from './relying'
import { takenCopy } from './takenCopy'

/** Said with every price put to a player, and again once a loan has changed the answer. */
function reach(state: GameState, myId: string): string {
  const me = state.players.find((p) => p.id === myId)
  const price = state.card && cashNeeded(state.card)
  if (!me || !state.card || !price || !cardMoves(state.card, state, me).accept) return ''
  return price > me.cash ? `It costs ${money(price)} and you are ${money(price - me.cash)} short.` : `It costs ${money(price)} and you have ${money(me.cash)}.`
}

/** What somebody has to answer, and whose problem it is. */
function asked({ kind, title, publicity }: Card): string {
  const from = publicity?.problem
  if (!from) return `were asked: ${title}.`
  return `were brought a ${kind}: ${title}. ${named(from)}. It came because ${from.why}.`
}

function cardNews(state: GameState, myId: string, name: string): string {
  const { card, lastRoll } = state
  if (!card) return ''
  if (card.craze) return crazeAnnouncement(state, myId)
  const mine = state.turnId === myId
  const taken = mine && takenCopy(card, myId)
  if (!mine && card.kind === 'dream' && card.taken) return `${name} won their dream, ${card.title}. The game goes on, and the most points at the end wins.`
  const cash = state.players.find((p) => p.id === myId)?.cash ?? 0
  if (taken) return [taken, sellerHindsight(card), `You have ${money(cash)} left.`].filter(Boolean).join(' ')
  if (mine && card.haggle) return [sellerNews(card), reach(state, myId), 'Waiting for you.'].filter(Boolean).join(' ')
  const roll = lastRoll?.playerId === state.turnId ? `rolled ${rolled(lastRoll)} and ` : ''
  if (state.waiting.includes(myId) && mine && card.publicity) return `${roll ? `You ${roll}` : 'You '}${asked(card)} Waiting for you.`
  const hardship = hardshipOf(state, myId)
  return [
    `${mine ? 'You' : name} ${roll}landed on ${card.title}.`,
    hardship?.title ?? '',
    reach(state, myId),
    state.waiting.includes(myId) ? 'Waiting for you.' : '',
  ].filter(Boolean).join(' ')
}

export function announcement(state: GameState, myId: string): string {
  const { pause } = state
  if (pause?.on) return 'The game is paused.'
  if (pause && isAskedToPause(state, myId)) return askedWords(state, pause)
  const mine = state.turnId === myId
  const player = state.players.find((p) => p.id === state.turnId)
  const name = player?.name ?? ''
  switch (state.phase) {
    case 'roll': {
      const passed = passedNews(state, myId).map((news) => `${news} `).join('')
      if (player?.escapedTurn === state.turnNo) return `${passed}${mine ? 'You have' : `${name} has`} escaped The Grind.${mine ? ' Roll to move.' : ''}`
      return passed + (mine ? 'Your turn. Roll to move.' : `${name}'s turn.`)
    }
    case 'choose':
      return mine ? 'Choose a small or big deal.' : `${name} is choosing a deal.`
    case 'card':
      return cardNews(state, myId, name)
    default:
      return ''
  }
}
