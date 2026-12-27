import type { ClientMessage, ServerMessage } from './protocol'

type Refusal = Extract<ServerMessage, { type: 'error' }>
export type Greeting = Extract<ClientMessage, { type: 'create' | 'join' }>

export const UNREACHABLE = "We can't reach the game. Check your internet connection, then try again."
export const OFFLINE = 'You are offline, so that did not go through. Try again once you are reconnected.'
export const ENDED = 'That game has ended. Create a new one, or join another.'
export const seatLost = (code: string) => `Your seat was given up while you were away. Join again with the code ${code}.`
export const EVICTED = 'The host removed you from that game. Create your own, or join another.'
export const TAKEN = 'You are now playing this game in another tab.'

/** Why a create or join was turned down, and what to do about it. */
export function explainGreeting(greeting: Greeting, { code, message }: Refusal) {
  const room = greeting.type === 'join' ? greeting.code : ''
  switch (code) {
    case 'no_room':
      return `There is no game with the code ${room}. Check it with whoever invited you, or create your own.`
    case 'room_full':
      return `Game ${room} is full. Ask the host to make room, or create your own.`
    case 'started':
      return `Game ${room} has already started. Ask to join the next one, or create your own.`
    default:
      return message
  }
}
