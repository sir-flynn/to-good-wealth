import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Column } from '../common/Column'
import text from '../common/text.module.css'
import { canGiveUp, giveUpValue, hobbyLine, missedMonths } from '../logic/hobby'
import type { ActionSender } from '../turn/useAction'

/** A hobby with the way to give it up, and whatever hobbies have left somebody with. */
export function HobbyColumn({ state, me, act, busy }: ActionSender & { state: GameState; me: Player }) {
  const { hobby, learnt = [] } = me
  if (!hobby && learnt.length === 0) return null
  return (
    <Column title={hobby ? 'Your hobby' : 'What you have learnt'}>
      {hobby && <p className={text.body}>{hobbyLine(me) ?? `${hobby.name}, which costs you nothing out here.`}{missedMonths(hobby)}</p>}
      {hobby && !hobby.done && <p className={text.quiet}>After five paydays: {hobby.gives}</p>}
      {learnt.map((thing) => <p key={thing.kind} className={text.quiet}>{thing.text}</p>)}
      {hobby && me.ring === 'inner' && (
        <>
          <p className={text.quiet}>{giveUpValue(hobby)}{canGiveUp(state, me) ? '' : ' You can give it up on your own turn, before you roll.'}</p>
          {canGiveUp(state, me) && <Button cue="ui-cancel" disabled={busy} onClick={() => act({ type: 'giveUp' })}>Give it up</Button>}
        </>
      )}
    </Column>
  )
}
