import { money } from '../../net/money'
import type { Abroad, GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Column } from '../common/Column'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { abroadFacts } from '../logic/abroad'
import type { ActionSender } from '../turn/useAction'

interface Props extends ActionSender { abroad: Abroad; state: GameState; me: Player }

const EXPLAINED = 'A business or shares you had before you left are free of tax if you sell them from here and stay away for five paydays. Property and hotels in Britain are taxed wherever you live. Living in Britain for too many days in a year ends it, and a year is four paydays.'

/** Living somewhere else: the days, the paydays, and the way home. */
export function AbroadColumn({ abroad, state, me, act, busy }: Props) {
  const mine = state.turnId === me.id && state.phase === 'roll'
  return (
    <Column title={`You live on ${abroad.place}`} explain={EXPLAINED}>
      <FactList facts={abroadFacts(abroad)} />
      {!mine && <p className={text.note}>You can come home on your own turn, before you roll.</p>}
      <Button cue="ui-confirm" disabled={busy || !mine} onClick={() => act({ type: 'comeHome' })}>{abroad.due > 0 ? `Come home, and pay ${money(abroad.due)}` : 'Come home'}</Button>
    </Column>
  )
}
