import { Told } from '../../affairs/Told'
import text from '../../common/text.module.css'
import { CrazeAnswers } from '../../craze/CrazeAnswers'
import { CrazeWorth } from '../../craze/CrazeFacts'
import { CrazeOutcome } from '../../craze/CrazeOutcome'
import { Ladder } from '../../craze/Ladder'
import { ruleFor } from '../../logic/craze'
import type { FormProps } from '.'

/** A turn of fame: the story, the clock and what it is worth, then three answers alike. */
export function CrazeForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { craze: face } = card
  if (!face) return null
  const { outcome } = face
  const asked = !outcome && me.craze
  const rule = asked && ruleFor(face, true)
  return (
    <Told
      form={outcome ? 'report' : 'story'}
      from={props}
      tale={!outcome && card.body}
      figures={asked && !asked.spoiled && <Ladder ladder={face.ladder} minutes={asked.minutes} />}
      facts={asked && <CrazeWorth face={face} craze={asked} />}
      rule={rule && <p className={text.quiet}>{rule}</p>}
      news={outcome?.text}
      asks={<CrazeAnswers face={face} state={state} me={me} act={act} busy={busy} />}
    >
      {outcome && <CrazeOutcome face={face} player={me} />}
    </Told>
  )
}
