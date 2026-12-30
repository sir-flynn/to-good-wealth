import type { Card } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import { Struck } from './Struck'
import type { ActionSender } from '../turn/useAction'

/** Every answer looks alike: which is the wise one is for the player to work out. One that their dream has crossed out keeps its place. */
export function Answers({ card, act, busy }: ActionSender & { card: Card }) {
  return (
    <ButtonRow>
      {card.publicity?.answers.map((label, option) => (
        option === card.publicity?.struck
          ? <Struck key={label} label={label} />
          : <Button key={label} disabled={busy} onClick={() => act({ type: 'answer', option })}>{label}</Button>
      ))}
    </ButtonRow>
  )
}
