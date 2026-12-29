import type { ReactNode } from 'react'
import type { Card, Player } from '../../net/protocol'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'

/** What becomes of what this player built. Only the way out is here until it is built. */
export const LastChoices = ({ children }: ActionSender & { card: Card; me: Player; /** The button that leaves it running. */ children: ReactNode }) => <ButtonRow>{children}</ButtonRow>
