import type { Player, Rates } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { FactList } from '../common/FactList'
import text from '../common/text.module.css'
import { clues, dealHindsight, rateFacts, rateNews } from '../logic/rates'
import { RateTable } from './RateTable'

/** What borrowing costs, and where it may be heading. */
export function BankRate({ rates, me }: { rates: Rates; me: Player }) {
  const { forecast, offer } = rates
  const news = rateNews(rates, me)
  return (
    <>
      {me.lastDeal && <p className={text.note}>{dealHindsight(me.lastDeal)}</p>}
      <FactList facts={rateFacts(rates, me)} />
      {me.ring === 'inner' && <RateTable rates={rates} me={me} />}
      {!offer && news && <p className={text.body}>{news}</p>}
      {offer && forecast && (
        <div>
          <p><strong>Forecast: {forecast.title.toLowerCase()}</strong><Explain about="the forecast">{forecast.body}</Explain></p>
          <FactList facts={clues(forecast)} />
        </div>
      )}
    </>
  )
}
