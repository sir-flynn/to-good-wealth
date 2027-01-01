import type { TaxNews } from '../../net/protocol'
import { EnvelopeMark } from '../letter/EnvelopeMark'
import { Letter } from '../letter/Letter'
import { gistOf, sumsOf } from '../logic/letters'
import { Decision } from './Decision'

/** A letter from the Ministry that wants nothing today, as a slip with what matters in it, and the whole of it on its own paper. */
export const LetterSlip = ({ news, to }: { news: TaxNews; to: string }) => (
  <Decision title={news.title} detail={gistOf(news.body)} mark={<EnvelopeMark />} sheet="A letter from the Ministry">
    <Letter to={to} title={news.title} body={news.body} stamp={news.stamp} sums={sumsOf(news)} />
  </Decision>
)
