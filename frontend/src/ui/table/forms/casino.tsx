import { AffairActions } from '../../affairs/AffairActions'
import { Besides, isSunk } from '../../affairs/Besides'
import { CasinoNote, casinoFacts } from '../../affairs/CasinoNote'
import { readingOf } from '../../affairs/reading'
import { Done, Told } from '../../affairs/Told'
import { HardshipNote } from '../../card/HardshipNote'
import { Button } from '../../common/Button'
import { Rows } from '../Rows'
import type { FormProps } from '.'

/** An evening at the wheel: how it is going, and then which bet, on what and for how much. Walking away is one of the answers. */
export function CasinoForm({ card, state, me, act, busy }: FormProps) {
  const { casino } = card
  const { theirs, watching, moves: { finish, accept }, tale } = readingOf(card, state, me)
  if (!casino) return null
  return (
    <Told
      form={casino.lesson && !theirs ? 'report' : 'offer'}
      card={card}
      theirs={theirs}
      tale={(!casino.last || watching) && tale}
      rule={<Rows rows={casinoFacts({ casino, house: state.house, watching })} />}
      news={`${casino.spins} ${casino.lesson ?? ''}`}
      answers={finish && (accept
        ? <AffairActions card={card} state={state} me={me} act={act} busy={busy}><Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button></AffairActions>
        : <Done label={finish} act={act} busy={busy} />)}
    >
      {isSunk(state) && <HardshipNote state={state} myId={me.id} />}
      <CasinoNote casino={casino} watching={watching} />
      <Besides card={card} state={state} me={me} watching={watching} />
    </Told>
  )
}
