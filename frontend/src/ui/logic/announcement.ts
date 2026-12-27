import type { GameState } from '../../net/protocol'
import { money } from '../../net/money'
import { crazeAnnouncement } from './craze'
import { rolled } from './dice'
import { sellerHindsight, sellerNews } from './haggling'
import { hardshipOf } from './hardship'
import { takenCopy } from './takenCopy'

function cardNews(state: GameState, myId: string, name: string): string {
  const { card, lastRoll } = state
  if (!card) return ''
  if (card.craze) return crazeAnnouncement(state, myId)
  const mine = state.turnId === myId
  const taken = mine && takenCopy(card, myId)
  if (!mine && card.kind === 'dream' && card.taken) return `${name} won their dream, ${card.title}. The game goes on, and the most points at the end wins.`
  const cash = state.players.find((p) => p.id === myId)?.cash ?? 0
  if (taken) return [taken, sellerHindsight(card), `You have ${money(cash)} left.`].filter(Boolean).join(' ')
  if (mine && card.haggle) return `${sellerNews(card)} Waiting for you.`
  const roll = lastRoll?.playerId === state.turnId ? `rolled ${rolled(lastRoll)} and ` : ''
  if (state.waiting.includes(myId) && mine && card.publicity) return `${roll ? `You ${roll}` : 'You '}were asked: ${card.title}. Waiting for you.`
  const hardship = hardshipOf(state, myId)
  return [
    `${mine ? 'You' : name} ${roll}landed on ${card.title}.`,
    hardship?.title ?? '',
    state.waiting.includes(myId) ? 'Waiting for you.' : '',
  ].filter(Boolean).join(' ')
}

export function announcement(state: GameState, myId: string): string {
  const mine = state.turnId === myId
  const player = state.players.find((p) => p.id === state.turnId)
  const name = player?.name ?? ''
  switch (state.phase) {
    case 'roll':
      if (player?.escapedTurn === state.turnNo) return `${mine ? 'You have' : `${name} has`} escaped The Grind.${mine ? ' Roll to move.' : ''}`
      return mine ? 'Your turn. Roll to move.' : `${name}'s turn.`
    case 'choose':
      return mine ? 'Choose a small or big deal.' : `${name} is choosing a deal.`
    case 'card':
      return cardNews(state, myId, name)
    default:
      return ''
  }
}
