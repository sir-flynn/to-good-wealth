import { CasinoNote, casinoFacts } from '../../affairs/CasinoNote'
import { CasinoTable } from '../../affairs/CasinoTable'
import { LeaveIt } from '../../affairs/Choice'
import { Told } from '../../affairs/Told'
import { cardMoves } from '../../logic/cardMoves'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** An evening at the wheel: how it is going, and then which bet, on what and for how much. Walking away is one of the answers. */
export function CasinoForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { casino } = card
  if (!casino) return null
  return (
    <Told
      form={casino.lesson ? 'report' : 'offer'}
      from={props}
      tale={!casino.last && card.body}
      rule={<Rows rows={casinoFacts({ casino, house: state.house })} />}
      news={`${casino.spins} ${casino.lesson ?? ''}`}
      asks={<CasinoTable casino={casino} me={me} act={act} busy={busy}><LeaveIt label={cardMoves(card, state, me).finish} act={act} busy={busy} /></CasinoTable>}
    >
      <CasinoNote casino={casino} />
    </Told>
  )
}
