import { Choices, LeaveIt } from '../../affairs/Choices'
import { Told } from '../../affairs/Told'
import { Button } from '../../common/Button'
import { cardMoves } from '../../logic/cardMoves'
import type { FormProps } from '.'

/** What becomes of everything somebody built. All three are equals, since it changes no points. */
export function LastForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const way = (label: string, option: 1 | 2) => <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'lastChoice', option })}><span>{label}</span></Button>
  return (
    <Told
      form="story"
      from={props}
      tale={card.body}
      asks={<Choices><LeaveIt label={cardMoves(card, state, me).finish} act={act} busy={busy} />{way('Hand it on', 1)}{way('Give it away', 2)}</Choices>}
    />
  )
}
