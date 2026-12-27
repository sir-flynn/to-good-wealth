import { invitedRoom, isWholeCode } from '../net/invite'

const PATH = '/about'

export const onAboutPage = () => location.pathname.replace(/\/$/, '') === PATH

/** Keeps the room, so somebody with an invitation can watch first and still join. */
export function aboutLink() {
  const code = invitedRoom()
  return code ? `${PATH}?room=${code}` : PATH
}

/**
 * What the way out leads to: the invitation, a seat somebody may have, or a game of their own. Only on the way out does it turn out
 * whether another tab is in that seat, so the words are true either way.
 */
export function wayOut(invited: string, seated: boolean): string {
  if (isWholeCode(invited)) return `Join game ${invited}`
  return seated ? 'Carry on to the game' : 'Create a game'
}
