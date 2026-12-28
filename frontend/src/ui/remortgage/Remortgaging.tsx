import { money } from '../../net/money'
import type { Player, Remortgage } from '../../net/protocol'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { isHome } from '../logic/remortgage'
import type { ActionSender } from '../turn/useAction'
import { RemortgageOffer } from './RemortgageOffer'

interface Props extends ActionSender { remortgages: Remortgage[]; me: Player; canBank: boolean }

/** A bigger mortgage on the home, and when a property could have one. */
export function Remortgaging({ remortgages, me, canBank, act, busy }: Props) {
  const home = remortgages.find(isHome)
  const most = home?.quotes.at(-1)
  return (
    <>
      {home && (
        <FactList facts={[
          { label: 'Your home', value: money(home.worth) },
          { label: `Bank lends up to ${home.limit}%`, value: money(Math.floor((home.worth * home.limit) / 100)) },
          { label: 'Mortgage now', value: money(home.owed) },
        ]} />
      )}
      {home && (canBank || !most) && (
        <RemortgageOffer remortgage={home} me={me} act={act} busy={busy}><p className={text.quiet}>{home.why}</p></RemortgageOffer>
      )}
      {!canBank && most && <p className={text.quiet}>Up to {money(most.cash)}, after a {money(most.fee)} fee, on your own turn.</p>}
      {remortgages.some((each) => !isHome(each)) && (
        <p className={text.quiet}>{home ? 'You can also borrow' : 'You can borrow'} against a property you bought, when your own turn brings a buyer for one like it.</p>
      )}
    </>
  )
}
