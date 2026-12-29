import type { ReactNode } from 'react'
import type { Card, Player } from '../../net/protocol'
import { ButtonRow } from '../common/ButtonRow'
import type { ActionSender } from '../turn/useAction'

/** The answers to something that needs mending, and the casino's table. Only the way out is here until it is built. */
export const AffairActions = ({ children }: ActionSender & { card: Card; me: Player; /** The button that walks away. */ children: ReactNode }) => <ButtonRow>{children}</ButtonRow>
