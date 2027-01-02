import type { TaxNews } from '../../net/protocol'
import { useGame, useMe } from '../../net/store'
import { EnvelopeMark } from '../letter/EnvelopeMark'
import { Letter } from '../letter/Letter'
import { useReadLetter } from '../letter/useLetters'
import { gistOf, sumsOf } from '../logic/letters'
import { Decision } from './Decision'

/** A letter from the Ministry that wants nothing today, as a slip with what matters in it, and the whole of it on its own paper. */
export const LetterSlip = ({ news, to }: { news: TaxNews; to: string }) => (
  <Decision title={news.title} detail={gistOf(news.body)} mark={<EnvelopeMark />} sheet="A letter from the Ministry">
    <Opened news={news} to={to} />
  </Decision>
)

function Opened({ news, to }: { news: TaxNews; to: string }) {
  useReadLetter(useGame(({ state }) => state), useMe() ?? undefined, news)
  return <Letter to={to} title={news.title} body={news.body} stamp={news.stamp} sums={sumsOf(news)} />
}
