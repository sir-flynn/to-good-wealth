import type { Card } from '../../net/protocol'
import { FactList } from '../common/FactList'
import { stageName } from '../logic/companyStage'

/** Which business a company card is about, and the stage it is at or would reach. */
export function CompanyFacts({ card }: { card: Card }) {
  const moving = !card.taken && (card.effect === 'grow' || card.effect === 'float')
  return (
    <FactList
      facts={[
        { label: 'Business', value: card.about ?? '' },
        ...(card.effect === 'close' ? [] : [{ label: moving ? 'Next stage' : 'Stage', value: stageName(card.stage) }]),
      ]}
    />
  )
}
