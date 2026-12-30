import { useId, type FC } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { DreamDecision } from '../affairs/DreamDecision'
import { DoorDecision } from '../closing/DoorDecision'
import { GroundsDecision } from '../court/GroundsDecision'
import { SuitDecision } from '../court/SuitDecision'
import { GiftDecision } from '../gifts/GiftDecision'
import { HobbyDecision } from '../hobby/HobbyDecision'
import { CoverDecision } from '../insurance/CoverDecision'
import { openDecisions, type DecisionKind } from '../logic/decisions'
import { RateDecision } from '../rates/RateDecision'
import { LateDecision } from '../tax/LateDecision'
import { StayDecision } from '../residency/StayDecision'
import { PartnerDecision } from '../romance/PartnerDecision'
import { VATDecision } from '../vat/VATDecision'
import styles from './Decisions.module.css'
import type { ActionSender } from './useAction'

export interface DecisionProps extends ActionSender { state: GameState; me: Player }

const LINES: Record<DecisionKind, FC<DecisionProps>> = {
  suit: SuitDecision, gift: GiftDecision, grounds: GroundsDecision, tax: LateDecision, vat: VATDecision, dream: DreamDecision, door: DoorDecision,
  cover: CoverDecision, rate: RateDecision, stay: StayDecision, hobby: HobbyDecision, partner: PartnerDecision,
}

/** Everything a player may settle before rolling, short enough to stay in view together. */
export function Decisions(props: DecisionProps) {
  const kinds = openDecisions(props.state, props.me)
  const title = useId()
  if (kinds.length === 0) return null
  return (
    <div>
      <h3 id={title} className={styles.title}>{kinds[0] === 'suit' ? 'Before you roll, you have a case to answer:' : 'Before you roll, you can settle:'}</h3>
      <ul className={styles.list} aria-labelledby={title}>
        {kinds.map((kind) => {
          const Line = LINES[kind]
          return <Line key={kind} {...props} />
        })}
      </ul>
    </div>
  )
}
