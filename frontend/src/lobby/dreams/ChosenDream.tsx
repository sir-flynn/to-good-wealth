import { useEffect } from 'react'
import type { Dream, Player } from '../../net/protocol'
import { callOff, lookClosely, useBoard } from '../../scene/store'
import { SeeWhere } from '../../scene/world/SeeWhere'
import { Button } from '../../ui/common/Button'
import text from '../../ui/common/text.module.css'
import { listOf } from '../../ui/logic/words'
import styles from './ChosenDream.module.css'
import { DreamPicture } from './DreamPicture'
import { DreamTerms } from './DreamTerms'

/** Where the keyboard is again once the papers are back. */
export const LOOK_CLOSELY = 'look-closely'

const NAMED = 2 // more names than this push out what it costs

interface Props { dream: Dream; others: Player[]; onSurprise: () => void }

/** The dream a player is saving for, as large as there is room for. Its words give way before what it costs. */
export function ChosenDream({ dream, others, onSurprise }: Props) {
  const coming = useBoard((board) => board.coming === dream.id)
  useEffect(() => callOff, [dream.id]) // whoever chooses another does not wait for this one
  return (
    <div className={styles.chosen}>
      <div className={styles.picture}><DreamPicture dreamId={dream.id} /></div>
      <div className={styles.ways}>
        <Button onClick={onSurprise}>Pick one for me</Button>
        <Button id={LOOK_CLOSELY} aria-busy={coming || undefined} onClick={() => lookClosely(dream.id)}>{coming ? 'The model is coming' : 'Look closely'}</Button>
        <SeeWhere placeId={dream.id} words="See the real place" />
      </div>
      <p role="status" className={text.hidden}>{coming && `The model of ${dream.name} is coming. You are taken to it once it is there.`}</p>
      <div className={styles.about} aria-live="polite">
        <h2 className={styles.name}>{dream.name}</h2>
        <Place dream={dream} others={others} className={styles.place} />
        <div className={styles.words}><Words dream={dream} /></div>
        {dream.brings && <div className={styles.brings}><h3>What it brings.</h3><p>{dream.brings}</p></div>}
        <div className={styles.terms}><DreamTerms dream={dream} /></div>
      </div>
    </div>
  )
}

export function Place({ dream, others, className }: { dream: Dream; others: Player[]; className?: string }) {
  const sharing = others.filter((player) => player.dreamId === dream.id).map((player) => player.name)
  return <p className={className}>{dream.location}{sharing.length > 0 && `. ${sharing.length > NAMED ? `${sharing.length} others` : listOf(sharing)} chose this too.`}</p>
}

export const Words = ({ dream }: { dream: Dream }) => <><p>{dream.blurb}</p>{dream.day && <p className={styles.day}>{dream.day}</p>}</>
