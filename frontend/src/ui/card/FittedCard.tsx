import { type ComponentProps, type ReactNode, useRef } from 'react'
import { PaperCard } from '../table/PaperCard'
import { PlacesContext } from '../table/usePlaces'
import styles from './FittedCard.module.css'
import { useFitted } from './useFitted'

interface Props extends Omit<ComponentProps<typeof PaperCard>, 'words'> { words: ReactNode }

/** A card whose emblem gives way to its words before any of them has to be scrolled to, and whose words fade where there are more. */
export function FittedCard({ words, answers, ...card }: Props) {
  const told = useRef<HTMLDivElement>(null)
  const { laid, more } = useFitted(told, card.form === 'deal')
  return (
    <PlacesContext value={laid}>
      <PaperCard {...card} words={<div ref={told} className={styles.words} data-more={more || undefined}>{words}</div>} answers={answers && <div className={styles.answers}>{answers}</div>} />
    </PlacesContext>
  )
}
