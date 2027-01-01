import { type ComponentProps, type CSSProperties, type ReactNode, type Ref, Suspense, useId, useLayoutEffect, useMemo, useRef } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { IconButton } from '../common/IconButton'
import { LOST } from '../common/Notices'
import { useDialog } from '../common/useDialog'
import { motion } from '../table/motion'
import { PaperCard, type PaperForm } from '../table/PaperCard'
import { type Box, placesFor } from '../table/places'
import { overWindow, PlacesContext } from '../table/usePlaces'
import { useWindow } from '../table/useWindow'
import styles from './Dealt.module.css'
import { TurnBar } from './TurnBar'

export interface DealtCard { title: string; form?: PaperForm; emblem?: ReactNode; /** The only part that scrolls. */ words: ReactNode; figures?: ReactNode; /** Always in view. */ answers?: ReactNode }

const SEATS = 64 // what stays in view above it on an upright phone

/** A card that a player has asked for, where any card is dealt. Closing it, by its corner, a press beside it or Escape, answers nothing. */
export function Dealt(props: DealtCard & { onClose: () => void }) {
  const { dialog, close, lost } = useDialog(props.onClose)
  return <Card {...props} dialog={dialog} close={close} lost={lost} />
}

/** One that came by itself. It lies there as any card does: all that is round it stays in reach, and it takes the keyboard from nobody, so it is no dialog, to whoever hears it or to what asks whether a sheet is open. */
export function Lying(props: DealtCard & { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => motion.opens?.(ref.current!), [])
  return <Card {...props} group={ref} close={props.onClose} />
}

interface CardProps extends DealtCard { /** For one that was asked for. */ dialog?: ComponentProps<'dialog'>; group?: Ref<HTMLDivElement>; close: () => void; lost?: boolean }

function Card({ title, form = 'offer', emblem, words, figures, answers, dialog, group, close, lost }: CardProps) {
  const { width, height } = useWindow()
  const id = useId()
  const places = useMemo(() => placesFor(width, height, { dealt: true, story: true }), [width, height])
  const { form: size, at } = places
  const [left, top, right, foot] = at.card!
  const box: Box = [left, size === 'upright' ? SEATS : top, right, foot]
  const Lies = dialog ? 'dialog' : 'div'
  return (
    <PlacesContext value={{ width, height, places }}>
      <Lies {...(dialog ?? { role: 'group', ref: group }) as object} className={styles.dealt} data-form={size} data-lying={dialog ? undefined : ''} data-on="dusk" style={{ ...overWindow(box, { width, height }), top: 'auto', '--high': `${box[3] - box[1]}px` } as CSSProperties} aria-labelledby={id}>
        {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
        <div className={styles.card}>
          <PaperCard form={form} title={title} titleId={id} emblem={size !== 'side' && emblem} words={<PartBoundary problem="This card did not load. Reload to see it. Your place is safe."><Suspense fallback={<p role="status">The rest of it is on its way.</p>}>{words}</Suspense></PartBoundary>} figures={figures} answers={answers} />
          <div className={styles.close} data-on="paper"><IconButton icon="close" label="Close" onClick={close} /></div>
        </div>
        {dialog && <TurnBar onClose={close} />}
      </Lies>
    </PlacesContext>
  )
}
