import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'

/** At the start of the turn of a wedding: how it turned out. */
export function PartnerNews({ state, me: { partner } }: { state: GameState; me: Player }) {
  if (partner?.status !== 'married' || partner.since !== state.turnNo) return null
  return (
    <>
      <p className={text.note}>You are married to {partner.name}.</p>
      {partner.truths?.map((truth) => <p key={truth} className={text.body}>{truth}</p>)}
    </>
  )
}
