import type { Card } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'

/** Every answer looks alike: which is the wise one is for the player to work out. */
export function Answers({ card, act, busy }: ActionSender & { card: Card }) {
  return (
    <ButtonRow>
      {card.publicity?.answers.map((label, option) => (
        <Button key={label} disabled={busy} onClick={() => act({ type: 'answer', option })}>{label}</Button>
      ))}
    </ButtonRow>
  )
}
