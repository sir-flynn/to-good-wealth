import type { Card } from '../../net/protocol'
import { Choices } from '../affairs/Choice'
import { Button } from '../common/Button'
import { Struck } from './Struck'
import type { ActionSender } from '../turn/useAction'

/** Every answer looks alike: which is the wise one is for the player to work out. One that their dream has crossed out keeps its place. */
export const Answers = ({ card: { publicity }, act, busy }: ActionSender & { card: Card }) => (
  <Choices>
    {publicity?.answers.map((label, option) => (option === publicity.struck
      ? <Struck key={label} label={label} />
      : <Button key={label} disabled={busy} onClick={() => act({ type: 'answer', option })}><span>{label}</span></Button>
    ))}
  </Choices>
)
