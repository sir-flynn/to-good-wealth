import type { ReactNode } from 'react'
import type { Card, GameState, Player } from '../../../net/protocol'
import type { CardForm } from '../../logic/formOf'
import type { ActionSender } from '../../turn/useAction'
import { BackingForm } from './backing'
import { BillForm } from './bill'
import { CallerForm } from './caller'
import { CasinoForm } from './casino'
import { CrazeForm } from './craze'
import { DreamForm } from './dream'
import { GivingForm } from './giving'
import { LastForm } from './last'
import { LetterForm } from './letter'
import { MeetingForm } from './meeting'
import { OutingForm } from './outing'
import { PaydayForm } from './payday'
import { PropertyForm } from './property'
import { ReportForm } from './report'
import { SaleForm } from './sale'
import { SharesForm } from './shares'
import { StayForm } from './stay'
import { StoryForm } from './story'
import { StrangerForm } from './stranger'

export interface FormProps extends ActionSender { card: Card; state: GameState; me: Player }

export const FORMS: Record<CardForm, (props: FormProps) => ReactNode> = {
  property: PropertyForm,
  shares: SharesForm,
  sale: SaleForm,
  stranger: StrangerForm,
  story: StoryForm,
  craze: CrazeForm,
  casino: CasinoForm,
  meeting: MeetingForm,
  last: LastForm,
  caller: CallerForm,
  bill: BillForm,
  letter: LetterForm,
  payday: PaydayForm,
  report: ReportForm,
  dream: DreamForm,
  stay: StayForm,
  outing: OutingForm,
  giving: GivingForm,
  backing: BackingForm,
}
