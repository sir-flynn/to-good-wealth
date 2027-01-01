import { CardStage } from '../../card/CardStage'
import { LetterStage } from '../../letter/LetterStage'
import { usePapers } from '../papers/usePapers'
import type { FormProps } from '.'

/** A letter from people who count on somebody. The table may hear of it, so the others get the card. */
export function LetterForm(props: FormProps) {
  const papers = usePapers()
  const { card, state, me } = props
  if (card.from) return <LetterStage {...props} />
  return papers && card.publicity && state.turnId === me.id ? <papers.People {...props} publicity={card.publicity} /> : <CardStage {...props} />
}
