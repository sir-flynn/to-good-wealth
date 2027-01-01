import { LOSSES } from '../logic/moments'
import { plural } from '../logic/words'
import type { PublicPlayer } from '../table/public'

/** What somebody may still earn by coming back from their losses, which everybody can see. */
export const comebackWords = ({ comebacks = [] }: Pick<PublicPlayer, 'comebacks'>): string[] =>
  comebacks.filter(({ back }) => !back).map(({ kind, points }) => `${plural(points, 'more point')} for coming back from ${LOSSES[kind]}`)
