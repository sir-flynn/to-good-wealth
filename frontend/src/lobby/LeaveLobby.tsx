import { useGame } from '../net/store'
import { Button } from '../ui/common/Button'

/** At once, as nothing has begun and the code lets them in again. */
export function LeaveLobby({ className }: { className?: string }) {
  const send = useGame((game) => game.send)
  return <Button className={className} cue="ui-cancel" onClick={() => send({ type: 'leave' })}>Leave</Button>
}
