import { isWholeCode } from '../net/invite'

const PATH = '/about'

export const onAboutPage = () => location.pathname.replace(/\/$/, '') === PATH

/** Keeps the query, so somebody with an invitation can watch first and still join. */
export const aboutLink = () => PATH + location.search

/** What the way out leads to: the invitation, a seat somebody already has, or a game of their own. */
export function wayOut(invited: string, seated: boolean): string {
  if (isWholeCode(invited)) return `Join game ${invited}`
  return seated ? 'Back to the game' : 'Create a game'
}
