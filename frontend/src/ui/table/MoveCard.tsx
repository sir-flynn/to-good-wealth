import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from 'react'
import panel from '../turn/ActionPanel.module.css'
import { MoveParts } from '../turn/MoveParts'
import { useKeepPlace } from '../turn/useKeepPlace'
import type { Move } from '../turn/useMove'
import styles from './MoveCard.module.css'
import type { Box } from './places'
import { usePlaces } from './usePlaces'

export interface Height { /** As it stands. */ stands: number; /** With everything in it, and nothing to scroll to. */ whole: number; /** The same without the emblem of a deal. */ least: number }

interface Props {
  move: Move
  /** Where a small card has its room. One that is dealt has the whole of its own place. */
  aside?: Box | null
  /** At the foot of that room, or in the middle of it. */
  foot?: boolean
  onHeight: (height: Height) => void
  /** First of all, where the things have left the table: what is in the bank book. */
  cash?: string
  inside?: ReactNode
  below?: ReactNode
  brief?: boolean
}

const EMBLEM = 162 // what the emblem of a deal takes of an upright phone

/** A paper gives way within itself, so what it would take is the sum of its parts. Whether it shows its emblem is settled by this, and has no say in it. */
function heightOf(card: HTMLElement, words: HTMLElement): Height {
  const paper = card.querySelector<HTMLElement>('[data-paper]')
  const stands = card.offsetHeight
  if (!paper) {
    const whole = stands + words.scrollHeight - words.clientHeight
    return { stands, whole, least: whole }
  }
  const { paddingTop, paddingBottom } = getComputedStyle(paper)
  const parts = [...paper.querySelectorAll<HTMLElement>('[data-part]')].reduce((sum, part) => sum + Math.max(part.offsetHeight, part.scrollHeight), 0)
  const least = Math.ceil(stands - paper.offsetHeight + parseFloat(paddingTop) + parseFloat(paddingBottom) + parts)
  return { stands, whole: least + (paper.dataset.paper === 'deal' ? EMBLEM : 0), least }
}

/** What a move has to say, on a card of dusk until its own form is there. */
export function MoveCard({ move, aside, foot, onHeight, cash, inside, below, brief }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const { places: { at, form } } = usePlaces()
  const notePlace = useKeepPlace({ get current() { return ref.current?.closest('section') ?? null } })

  useLayoutEffect(() => { // after every change, since what is inside may be new
    const [card, words] = [ref.current, content.current]
    if (!card || !words) return
    const measure = () => onHeight(heightOf(card, words))
    measure()
    const sizes = new ResizeObserver(measure)
    for (const part of [card, words, ...words.children, ...card.querySelectorAll('[data-part]')]) sizes.observe(part)
    return () => sizes.disconnect()
  })

  const die = at.dice
  const room: CSSProperties | undefined = aside && die ? { position: 'absolute', left: aside[0] - die[0], top: aside[1] - die[1], width: aside[2] - aside[0], height: aside[3] - aside[1] } : undefined
  return (
    <div className={aside ? styles.aside : styles.dealt} style={room} data-foot={foot || undefined}>
      <div ref={ref} className={`${panel.panel} ${styles.card}`} data-on="dusk" data-card={aside ? 'small' : 'dealt'} data-tight={form !== 'laptop' || undefined} onFocus={notePlace}>
        {cash && <p className={styles.cash}><span>Cash</span> <b>{cash}</b></p>}
        <MoveParts move={move} content={content} inside={inside} below={below} brief={brief} />
      </div>
    </div>
  )
}
