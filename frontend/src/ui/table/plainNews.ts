import type { GameState, Player } from '../../net/protocol'
import { onOwnDream } from '../logic/cardMoves'
import { latestChange } from '../logic/cash'
import { rollsLeft } from '../logic/closing'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'
import { signedMoney } from '../logic/signedMoney'
import type { Slip } from '../logic/slips'
import type { ThingName } from '../logic/things'

/** As slips, until `ui/logic/slips` has all of them: why the cash changed, a report nobody has read, and that a dream can be bought. */
export function plainNews(state: GameState, me: Player, unread: boolean): Partial<Record<ThingName, Slip[]>> {
  const last = latestChange(me.cashMoves)
  const buying = state.phase === 'card' && state.turnId === me.id && onOwnDream(state, me) // its card says the rest
  const dream = !buying && dreamReady(state, me) && rollsLeft(state, me) > 0 && dreamOf(state, me)
  return {
    ...(last && { book: [{ key: 'cash', rank: last.change < 0 ? 'cost' : 'brought', words: `${signedMoney(last.change)} ${last.why}`, laptop: `${signedMoney(last.change)} ${last.why}`, phone: signedMoney(last.change), until: 'roll' }] }),
    ...(unread && state.companies?.length && { shares: [{ key: 'report', rank: 'brought', words: 'There is a new report', laptop: 'New report', phone: 'New', mark: true, until: 'opened' }] }),
    ...(dream && { dream: [{
      key: 'ready', rank: 'due', mark: true, until: 'settled', laptop: 'Ready to buy', phone: 'Ready',
      words: me.reserved ? `You can buy ${dream.name}, at the start of your turn, wherever you are` : `Reach ${dream.name} to buy it, ${dreamAhead(state, me)}. You cannot roll past it`,
    }] }),
  }
}
