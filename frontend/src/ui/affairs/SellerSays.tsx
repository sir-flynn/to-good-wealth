import { money } from '../../net/money'
import type { Card, Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import text from '../common/text.module.css'
import { lost } from '../logic/haggling'
import { withSnag } from '../logic/takenCopy'

const READING = 'Most sellers tell the truth. When there is a snag, what they say about it usually gives it away. A survey costs a little, and is right about nine times in ten.'

/** On a big deal: how far its figures can be trusted, what a survey found and, once it is bought, any snag. */
export function SellerSays({ card, me, mine }: { card: Card; me: Player; mine: boolean }) {
  const survey = card.approach?.check
  if (card.snag) {
    const pays = mine ? withSnag(card, me)?.cashflow : undefined
    return (
      <div>
        <p className={text.note}>There was a snag.</p>
        <p className={text.body}>{card.snag}{pays !== undefined && pays !== card.cashflow && ` It pays you ${money((card.cashflow ?? 0) - pays)} less than the seller said.`}</p>
        {mine && <p className={text.quiet}>Doing it up puts that right. You could also sell it on.</p>}
      </div>
    )
  }
  if (card.taken || lost(card)) return null
  return (
    <>
      {survey && <p className={text.body}><strong>The survey: {survey.title.charAt(0).toLowerCase() + survey.title.slice(1)}.</strong> {survey.body}</p>}
      {card.sayso && <p className={text.quiet}>These figures are the seller's word for it.<Explain about="the seller's word worth">{READING}</Explain></p>}
    </>
  )
}
