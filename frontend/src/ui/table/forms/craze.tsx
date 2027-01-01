import { readingOf, Told } from '../../affairs/Told'
import text from '../../common/text.module.css'
import { CrazeAnswers } from '../../craze/CrazeAnswers'
import { CrazeWorth } from '../../craze/CrazeFacts'
import { CrazeStage } from '../../craze/CrazeStage'
import { Ladder } from '../../craze/Ladder'
import { ruleFor } from '../../logic/craze'
import type { FormProps } from '.'

/** A turn of fame: the story, the clock and what it is worth, then three answers alike. */
export function CrazeForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { craze: face } = card
  const reading = readingOf(card, state, me)
  const { theirs, tale } = reading
  if (!face) return null
  const { outcome } = face
  const asked = !outcome && !theirs && me.craze
  const rule = asked && ruleFor(face, true)
  return (
    <Told
      form={outcome ? 'report' : 'story'}
      from={props}
      reading={reading}
      tale={!outcome && tale}
      figures={asked && !asked.spoiled && <Ladder ladder={face.ladder} minutes={asked.minutes} />}
      facts={asked && <CrazeWorth face={face} craze={asked} whose="Your" explained />}
      rule={rule && <p className={text.quiet}>{rule}</p>}
      news={outcome?.text}
      asks={<CrazeAnswers face={face} state={state} me={me} act={act} busy={busy} />}
    >
      {!asked && <CrazeStage card={card} state={state} mine={!theirs} />}
      {theirs && outcome && <p className={text.quiet}>{tale}</p>}
    </Told>
  )
}
