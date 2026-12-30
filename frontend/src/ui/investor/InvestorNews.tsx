import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { priceMove, stakeIn } from '../logic/investing'

/** What a player's shares stand at as their turn begins. The way in to the market is always beside their money. */
export function InvestorNews({ state, me }: { state: GameState; me: Player }) {
  const held = (state.companies ?? []).filter(({ id }) => stakeIn(me, id)).map((company) => `${company.name} at ${money(company.price)}${priceMove(company)}`)
  return held.length > 0 && <p className={text.quiet}>You hold shares in {held.join('; ')}.</p>
}
