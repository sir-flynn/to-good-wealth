import type { Craze, CrazeCard } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { allWorths, turnsSoFar, worthLine } from '../logic/craze'

interface WorthProps { face: CrazeCard; craze: Craze }

/** What the time in hand is worth or, on the last card, how it came to that. */
export function CrazeWorth({ face, craze }: WorthProps) {
  if (face.step === 4) return craze.past.length > 0 && <p>Your turns so far: {turnsSoFar(craze)}</p>
  return <div>{worthLine(face, craze.minutes).split(/ (?=At |For good: )/).map((line, i, { length }) => <p key={line}>{line}{i === length - 1 && <Explain about="each step worth">{allWorths(face)}</Explain>}</p>)}</div>
}
