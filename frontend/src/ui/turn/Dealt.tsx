import { type CSSProperties, type ReactNode, useEffect, useMemo } from 'react'
import { IconButton } from '../common/IconButton'
import { LOST } from '../common/Notices'
import { useDialog } from '../common/useDialog'
import { PaperCard, type PaperForm } from '../table/PaperCard'
import { type Box, placesFor } from '../table/places'
import { overWindow, PlacesContext } from '../table/usePlaces'
import { useWindow } from '../table/useWindow'
import styles from './Dealt.module.css'
import { TurnBar } from './TurnBar'

export interface DealtCard { title: string; form?: PaperForm; emblem?: ReactNode; /** The only part that scrolls. */ words: ReactNode; figures?: ReactNode; /** Always in view. */ answers?: ReactNode }

const SEATS = 64 // what stays in view above it on an upright phone

/** A card that a player has asked for, where any card is dealt. Closing it, by its corner, a press beside it or Escape, answers nothing. */
export function Dealt({ title, form = 'offer', emblem, words, figures, answers, onClose }: DealtCard & { onClose: () => void }) {
  const { dialog, close, lost } = useDialog(onClose)
  const { width, height } = useWindow()
  const places = useMemo(() => placesFor(width, height, { dealt: true, story: true }), [width, height])
  const { form: size, at } = places
  const [left, top, right, foot] = at.card!
  const box: Box = [left, size === 'upright' ? SEATS : top, right, foot]
  const { ref } = dialog
  useEffect(() => ref.current?.querySelector('h1')?.focus({ preventScroll: true }), [ref])
  return (
    <PlacesContext value={{ width, height, places }}>
      <dialog {...dialog} className={styles.dealt} data-form={size} data-on="dusk" style={{ ...overWindow(box, { width, height }), top: 'auto', '--high': `${box[3] - box[1]}px` } as CSSProperties} aria-label={title}>
        {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
        <div className={styles.card}>
          <PaperCard form={form} title={title} emblem={size !== 'side' && emblem} words={words} figures={figures} answers={answers} />
          <div className={styles.close} data-on="paper"><IconButton icon="close" label="Close" onClick={close} /></div>
        </div>
        <TurnBar onClose={close} />
      </dialog>
    </PlacesContext>
  )
}

/** A part of a card that is still drawn for dusk, until its owner has put it on paper. */
export const OnDusk = ({ children }: { children: ReactNode }) => <div className={styles.dusk} data-on="dusk">{children}</div>
