import { Besides, isSunk } from '../../affairs/Besides'
import { readingOf } from '../../affairs/reading'
import { Done, Told } from '../../affairs/Told'
import { HardshipNote } from '../../card/HardshipNote'
import text from '../../common/text.module.css'
import { CrazeAnswers } from '../../craze/CrazeAnswers'
import { CrazeWorth } from '../../craze/CrazeFacts'
import { CrazeStage } from '../../craze/CrazeStage'
import { Ladder } from '../../craze/Ladder'
import { ruleFor } from '../../logic/craze'
import type { FormProps } from '.'

/** A turn of fame: the story, the clock and what it is worth, then three answers alike. */
export function CrazeForm({ card, state, me, act, busy }: FormProps) {
  const { craze: face } = card
  const { theirs, watching, moves, tale } = readingOf(card, state, me)
  if (!face) return null
  const { outcome } = face
  const asked = !outcome && !theirs
  const rule = asked && ruleFor(face, true)
  return (
    <Told
      form={outcome ? 'report' : 'story'}
      card={card}
      theirs={theirs}
      tale={!outcome && tale}
      figures={asked && me.craze && !me.craze.spoiled && <Ladder ladder={face.ladder} minutes={me.craze.minutes} />}
      facts={asked && me.craze && <CrazeWorth face={face} craze={me.craze} whose="Your" explained />}
      rule={rule && <p className={text.quiet}>{rule}</p>}
      news={outcome?.text}
      answers={moves.finish && (moves.accept ? <CrazeAnswers face={face} state={state} me={me} act={act} busy={busy} /> : <Done label={moves.finish} act={act} busy={busy} />)}
    >
      {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      {!asked && <CrazeStage card={card} state={state} mine={!theirs} />}
      {watching && outcome && <p className={text.quiet}>{tale}</p>}
      <Besides card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}
