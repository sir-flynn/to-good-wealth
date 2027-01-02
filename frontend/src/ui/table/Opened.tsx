import { type CSSProperties, type ReactNode, useId, useLayoutEffect, useRef, useState } from 'react'
import { LOST } from '../common/Notices'
import { useDialog } from '../common/useDialog'
import { TurnBar } from '../turn/TurnBar'
import styles from './Opened.module.css'
import type { Box } from './places'
import { type SheetTab, SheetTabs, tabIds } from './SheetTabs'
import { type Laid, overWindow, PlacesContext } from './usePlaces'
import { useWindow } from './useWindow'

/** What it is bound in, which says what thing it is. Without one it is a sheet of paper with its title on it. */
export type Look = 'paper' | 'book' | 'passport' | 'picture' | 'folder' | 'flag' | 'plate' | 'post' | 'place' | 'everybody'

export interface OpenedTabs { label: string; list: SheetTab[]; /** Where it begins, for tabs that bring what they open. */ start?: string; /** For whoever turns the pages by themselves. */ chosen?: string; onChoose?: (name: string) => void; /** For whoever only wants to know which is open. */ onTurn?: (name: string) => void; /** The start of the ids of its tabs and pages. */ id?: string }

interface Props {
  title: string
  look?: Look
  onClose: () => void
  /** "Close the book", on the button that does. */
  closes?: string
  /** One line under the title, where that stands in a column. */
  note?: ReactNode
  /** Its parts, one in view at a time. Where the tabs stand goes by the size of the window. */
  tabs?: OpenedTabs
  /** What stands with the tabs and is none, such as the way to another thing. */
  beside?: ReactNode
  /** Beside the way to close it. */
  more?: ReactNode
  /** Where it lies, if not where every opened thing does. */
  at?: (laid: Laid) => Box | undefined
  children?: ReactNode
}

/** A thing opened over the board. All else is out of reach until it is closed, which Escape and a press beside it do too. */
export function Opened({ title, look = 'paper', onClose, closes = 'Close', note, tabs, beside, more, at, children }: Props) {
  const { dialog, close, lost } = useDialog(onClose)
  const own = useId()
  const laid = useWindow()
  const { places: { form, tabs: side, sheet } } = laid
  const box = at?.(laid) ?? sheet
  const [turned, setTurned] = useState(tabs?.start)
  const list = tabs?.list ?? []
  const wanted = tabs?.chosen ?? turned
  const chosen = list.find(({ name }) => name === wanted)?.name ?? list[0]?.name // a part may go while it is open
  const group = tabs?.id ?? own
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { body.current?.scrollTo(0, 0) }, [turned]) // the part just opened starts from its beginning
  const held = look === 'place' || look === 'everybody' // cards of the table, and no paper
  return (
    <PlacesContext value={laid}>
      <dialog
        {...dialog}
        className={styles.opened}
        data-look={look}
        data-form={form}
        data-tabs={side}
        data-on={look === 'paper' && form === 'laptop' ? 'paper' : 'dusk'}
        data-top={box[1] <= 0 || undefined}
        style={{ ...overWindow(box, laid), '--high': `${box[3] - box[1]}px`, '--tabs': list.length } as CSSProperties}
        aria-labelledby={`${own}title`}
      >
        <div className={styles.cover}>
          <header className={styles.header}>
            <h1 id={`${own}title`} tabIndex={-1} className={styles.title}>{title}</h1>
            {note && form === 'side' && <div className={styles.note}>{note}</div>}
          </header>
          {(list.length > 1 || beside) && (
            <>
            {!held && <i className={styles.side} aria-hidden="true" />}
            <div className={styles.tabs}>
              {list.length > 1 && <SheetTabs label={tabs!.label} list={list} chosen={chosen} group={group} upright={form === 'side' || side === 'right'} onChoose={tabs!.onChoose ?? ((name) => { setTurned(name); tabs!.onTurn?.(name) })} />}
              {beside}
            </div>
            </>
          )}
          <div className={styles.paper} data-on={held ? 'dusk' : 'paper'}>
            {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
            <div ref={body} className={styles.body}>
              {children}
              {list.map(({ name, content }) => content !== undefined && (list.length === 1 ? <Whole key={name}>{content}</Whole> : (
                <div key={name} role="tabpanel" id={tabIds(group, name).page} aria-labelledby={tabIds(group, name).tab} hidden={name !== chosen} className={styles.page}>{content}</div>
              )))}
            </div>
            <TurnBar onClose={close} />
          </div>
          <div className={styles.foot}>{more}<button type="button" className={`button ${styles.close}`} onClick={close}>{closes}</button></div>
        </div>
      </dialog>
    </PlacesContext>
  )
}

const Whole = ({ children }: { children: ReactNode }) => <div className={styles.page}>{children}</div>
