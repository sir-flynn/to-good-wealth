import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { suits } from '../logic/fame'
import { withArticle } from '../logic/words'
import type { ActionSender } from '../turn/useAction'
import { Noticed } from './Noticed'

interface Props extends ActionSender { state: GameState; me: Player }

/** At the start of a turn: whoever this player is seeing, with the choice to marry or part, or how a wedding turned out. */
export function PartnerNews({ state, me, act, busy }: Props) {
  const { partner, style } = me
  if (!partner) return null
  if (partner.status === 'married') {
    if (partner.since !== state.turnNo) return null
    return (
      <>
        <p className={text.note}>You are married to {partner.name}.</p>
        {partner.truths?.map((truth) => <p key={truth} className={text.body}>{truth}</p>)}
      </>
    )
  }
  return (
    <>
      <p className={text.body}>You are seeing {partner.name}, {withArticle(partner.job)}. {partner.clues.at(-1)}</p>
      <ButtonRow>
        <Button disabled={busy || partner.wedding > me.cash} onClick={() => act({ type: 'marry' })}>Marry {partner.name}, {money(partner.wedding)}</Button>
        <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'part' })}>Part, kindly</Button>
      </ButtonRow>
      <p className={text.quiet}>Decide now, or roll and see how it goes.</p>
      <Noticed partner={{ ...partner, clues: partner.clues.slice(0, -1) }} />
      {style && !me.fame && <p className={text.quiet}>{suits(style)}</p>}
    </>
  )
}
