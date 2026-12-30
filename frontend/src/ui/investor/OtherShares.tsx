import type { Holding, Player } from '../../net/protocol'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { Lines } from '../money/Lines'
import { holdingLine } from '../logic/balanceSheet'

/** Shares that came from cards, for somebody who looks for them here. */
export const OtherShares = ({ holdings, ring }: { holdings: Holding[]; ring: Player['ring'] }) => (
  <Section title="Your other shares">
    <Lines lines={holdings.map(holdingLine)} />
    <p className={text.quiet}>
      These publish no reports. {ring === 'inner'
        ? 'You can sell when a card for the same company comes up, on anybody\'s turn.'
        : 'The latest card for a company sets its price, and you can sell at the start of your own turn.'}
    </p>
  </Section>
)
