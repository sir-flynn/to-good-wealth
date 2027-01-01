import type { Craze, CrazeCard, Player } from '../../net/protocol'
import { CouldAnswer } from '../affairs/CouldAnswer'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { allWorths, ruleFor, timeInHand, turnsSoFar, worthLine } from '../logic/craze'
import { Ladder } from './Ladder'

interface WorthProps { face: CrazeCard; craze: Craze; whose: string; /** With a question mark, for whoever has to decide. */ explained?: boolean }

/** What the time in hand is worth or, on the last card, how it came to that. */
export function CrazeWorth({ face, craze, whose, explained }: WorthProps) {
  if (face.step === 4) return craze.past.length > 0 && <p>{whose} turns so far: {turnsSoFar(craze)}</p>
  return <div>{worthLine(face, craze.minutes).split(/ (?=At |For good: )/).map((line, i, { length }) => <p key={line}>{line}{explained && i === length - 1 && <Explain about="each step worth">{allWorths(face)}</Explain>}</p>)}</div>
}

/** For everybody else, below the story: how long is left, the rule or the hint, the clock, and what could be answered. */
export function CrazeFacts({ face, player }: { face: CrazeCard; player: Player }) {
  const { craze } = player
  if (!craze) return null
  const rule = ruleFor(face, false)
  return (
    <>
      <p className={text.note}>{timeInHand(player, false)}</p>
      {rule && <p>{rule}</p>}
      {!craze.spoiled && <Ladder ladder={face.ladder} minutes={craze.minutes} />}
      <CrazeWorth face={face} craze={craze} whose="Their" />
      <CouldAnswer answers={face.answers.map(({ label, detail }) => ({ label: `${label}.`, value: `${detail}.` }))} />
    </>
  )
}
