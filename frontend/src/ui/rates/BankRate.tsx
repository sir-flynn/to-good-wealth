import type { Player, Rates } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { clues, dealHindsight, rateFacts, rateNews } from '../logic/rates'

/** What borrowing costs, and where it may be heading. */
export function BankRate({ rates, me }: { rates: Rates; me: Player }) {
  const { forecast, offer } = rates
  return (
    <>
      {me.lastDeal && <p className={text.note}>{dealHindsight(me.lastDeal)}</p>}
      <FactList facts={rateFacts(rates, me)} />
      {!offer && rateNews(rates, me).map((line) => <p key={line} className={text.body}>{line}</p>)}
      {offer && forecast && (
        <div>
          <p><strong>Forecast: {forecast.title.toLowerCase()}</strong><Explain about="the forecast">{forecast.body}</Explain></p>
          <FactList facts={clues(forecast)} />
        </div>
      )}
    </>
  )
}
