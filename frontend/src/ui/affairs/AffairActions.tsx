import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../net/protocol'
import { CheckFirst } from '../approach/ApproachChoice'
import { ButtonRow } from '../common/ButtonRow'
import { mendingOf } from '../logic/mending'
import type { ActionSender } from '../turn/useAction'
import { RowAnswers } from '../rows/RowAnswers'
import { ReturnAnswers } from '../tax/ReturnAnswers'
import { CasinoTable } from './CasinoTable'
import { MendingAnswers } from './MendingAnswers'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; /** The button that walks away. */ children: ReactNode }

/** The answers to something that needs mending or to a letter about tax, and the casino's table. */
export function AffairActions({ card, children, ...rest }: Props) {
  const mending = mendingOf(card)
  if (card.row) return <RowAnswers face={card.row} act={rest.act} busy={rest.busy} />
  if (card.return) return <ReturnAnswers me={rest.me} figures={card.return} act={rest.act} busy={rest.busy} />
  if (mending) return <MendingAnswers {...rest} mending={mending} first={card.approach && <CheckFirst approach={card.approach} me={rest.me} act={rest.act} busy={rest.busy} />}>{children}</MendingAnswers>
  if (card.casino) return <CasinoTable {...rest} casino={card.casino}>{children}</CasinoTable>
  return <ButtonRow>{children}</ButtonRow>
}
