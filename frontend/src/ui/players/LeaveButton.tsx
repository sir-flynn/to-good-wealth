import { useState } from 'react'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'

export function LeaveButton() {
  const send = useGame((s) => s.send)
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button onClick={() => setAsking(true)}>Leave the game</Button>
  return (
    <>
      <p className={text.body}>Leave for good? You cannot come back to this game.</p>
      <Button primary onClick={() => setAsking(false)}>Stay</Button>
      <Button cue="ui-cancel" onClick={() => send({ type: 'leave' })}>Leave the game</Button>
    </>
  )
}
