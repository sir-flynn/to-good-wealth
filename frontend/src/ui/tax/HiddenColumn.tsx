import { money } from '../../net/money'
import type { GameState, Hidden, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { Column } from '../common/Column'
import text from '../common/text.module.css'
import { tellShut } from '../logic/hidden'
import type { ActionSender } from '../turn/useAction'
import { HiddenFacts } from './HiddenFacts'

interface Props extends ActionSender { state: GameState; me: Player }

const OWNING_UP = 'Not telling the Ministry about money is tax evasion, and a crime. You can put it right at any time. It costs far less before anybody asks.'

/** On the balance sheet, for as long as there is something to own up to. */
export function HiddenColumn(props: Props) {
  const hidden = useGame((game) => game.mine?.hidden)
  return hidden ? <NotDeclared hidden={hidden} {...props} /> : null
}

export function NotDeclared({ hidden, state, me, act, busy }: Props & { hidden: Hidden }) {
  const shut = tellShut(state, me)
  return (
    <Column title="The Ministry does not know" explain={OWNING_UP}>
      <HiddenFacts hidden={hidden} />
      {shut && <p className={text.note}>{shut}</p>}
      {hidden.total > me.cash && <p className={text.quiet}>What you cannot pay today comes out of your next payday.</p>}
      <Button cue="ui-confirm" disabled={busy || shut !== null} onClick={() => act({ type: 'tellMinistry' })}>Tell the Ministry, for {money(hidden.total)}</Button>
    </Column>
  )
}
