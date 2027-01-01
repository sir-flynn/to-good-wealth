import { type ReactNode, Suspense } from 'react'
import { notYetMissing } from '../../../newRelease'
import { partOf } from '../../../part'
import { PartBoundary } from '../../../PartBoundary'
import { SmallCard } from '../../turn/SmallCard'
import type { EmblemName } from '../emblems/names'
import { PaperCard } from '../PaperCard'
import type { Dealt, StageProps } from './props'

const AGAIN_MS = [1000, 3000, 6000] // a line that was cut is mostly back by then

/** All cards come together, as soon as a game opens. Whoever waits for one has it asked for a few times more before the page gives up on it. */
async function fetchCards(): Promise<typeof import('./cards')> {
  for (const pause of AGAIN_MS) {
    try {
      return await import('./cards')
    } catch (error) {
      notYetMissing(error)
      await new Promise((done) => setTimeout(done, pause))
    }
  }
  return import('./cards')
}

export const Cards = partOf(fetchCards, 'Cards')
const Emblem = partOf(fetchCards, 'Emblem')
/** For a card that is no form, with the pictures of those that are. */
export const Picture = ({ name }: { name: EmblemName }) => <PartBoundary><Suspense fallback={<span />}><Emblem name={name} square /></Suspense></PartBoundary>

/** What lies on the cards of some slips, which comes with the other cards. */
export const INSIDE = {
  Suit: partOf(fetchCards, 'SuitChoice'), Grounds: partOf(fetchCards, 'GroundsChoice'), Gift: partOf(fetchCards, 'GiftChoice'),
  Stay: partOf(fetchCards, 'StayChoice'), Partner: partOf(fetchCards, 'PartnerChoice'),
}

/** As a game opens. */
export const fetchDealt = () => Promise.all([Cards, Emblem, ...Object.values(INSIDE)].map((part) => part.fetch()))

/** What a card is called and where its picture will be, until the rest of it is here. Of somebody else's it says only whose it is. */
export function Coming({ dealt, state, me, question }: StageProps & { dealt: Dealt }): ReactNode {
  const onCard = dealt === 'card' || dealt === 'letter'
  const player = onCard && state.card?.kind !== 'backing' && state.turnId !== me.id && state.players.find(({ id }) => id === state.turnId)
  if (player) return <SmallCard title={`${player.name}'s card`} colour={player.colour} emblem={<span />} />
  const title = dealt === 'sleeping' ? question?.title : onCard ? state.card?.title : 'There is news for you'
  return title && <PaperCard form="report" title={title} emblem={<span />} words={<p role="status">The rest of it is on its way.</p>} />
}

/** One of the moments that are dealt as a card. One that failed has no say in the next. */
export const dealtAs = (dealt: Dealt) => (props: StageProps) => (
  <PartBoundary key={props.moment} problem="This card did not load. Reload to see it. Your place is safe.">
    <Suspense fallback={<Coming dealt={dealt} {...props} />}><Cards dealt={dealt} {...props} /></Suspense>
  </PartBoundary>
)
