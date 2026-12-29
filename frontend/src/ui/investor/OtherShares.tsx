import type { Holding } from '../../net/protocol'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { Lines } from '../money/Lines'
import { holdingLine } from '../logic/balanceSheet'

/** Shares that came from cards, for somebody who looks for them here. */
export const OtherShares = ({ holdings }: { holdings: Holding[] }) => (
  <Section title="Your other shares">
    <Lines lines={holdings.map(holdingLine)} />
    <p className={text.quiet}>These publish no reports. You can sell when a card for the same company comes up, on anybody's turn.</p>
  </Section>
)
