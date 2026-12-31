import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Section } from '../common/Section'
import text from '../common/text.module.css'

/** What a good name may bring, on the sheet about it. */
export function HonourRule({ state, me }: { state: GameState; me: Player }) {
  const near = useGame(({ mine }) => mine?.honours?.near)
  const from = state.race?.worth.honourFrom
  if (!from) return null
  return (
    <Section title="Honours">
      {near && <p className={text.body}>{near}</p>}
      <p className={text.quiet}>{me.honour ? 'You have been honoured. It is yours for as long as your reputation stays at 30 or more.' : `Somebody who begins two turns running with a reputation of ${from} or more may have a letter from the Cabinet Office, with the offer of a knighthood. It is never certain, it brings no points, and it cannot be bought.`}</p>
    </Section>
  )
}
