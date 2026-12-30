import type { ReactNode } from 'react'
import type { Card, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'

/** What becomes of what this player built, as equals, since it changes no points. */
export function LastChoices({ act, busy, children }: ActionSender & { card: Card; me: Player; /** The button that leaves it running. */ children: ReactNode }) {
  return (
    <ButtonRow>
      {children}
      <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'lastChoice', option: 1 })}>Hand it on</Button>
      <Button cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'lastChoice', option: 2 })}>Give it away</Button>
    </ButtonRow>
  )
}
