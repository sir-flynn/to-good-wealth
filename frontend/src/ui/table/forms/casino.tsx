import { CasinoNote, casinoFacts } from '../../affairs/CasinoNote'
import { CasinoTable } from '../../affairs/CasinoTable'
import { LeaveIt } from '../../affairs/Choice'
import { readingOf, Told } from '../../affairs/Told'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** An evening at the wheel: how it is going, and then which bet, on what and for how much. Walking away is one of the answers. */
export function CasinoForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { casino } = card
  const reading = readingOf(card, state, me)
  const { theirs, watching, moves, tale } = reading
  if (!casino) return null
  return (
    <Told
      form={casino.lesson && !theirs ? 'report' : 'offer'}
      from={props}
      reading={reading}
      tale={(!casino.last || watching) && tale}
      rule={<Rows rows={casinoFacts({ casino, house: state.house, watching })} />}
      news={`${casino.spins} ${casino.lesson ?? ''}`}
      asks={<CasinoTable casino={casino} me={me} act={act} busy={busy}><LeaveIt label={moves.finish} act={act} busy={busy} /></CasinoTable>}
    >
      <CasinoNote casino={casino} watching={watching} />
    </Told>
  )
}
