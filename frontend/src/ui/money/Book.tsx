import { type CSSProperties, type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { audio } from '../../audio'
import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import { LOST } from '../common/Notices'
import text from '../common/text.module.css'
import { useUnread } from '../investor/useUnread'
import { useOpenPanel } from '../panels'
import { useOnTable } from '../table/onTable'
import { Mark } from '../table/Slip'
import { fromTop, PlacesContext } from '../table/usePlaces'
import { TurnBar } from '../turn/TurnBar'
import styles from './Book.module.css'
import { HalvesContext } from './Page'
import { type GoToPage, PageContext, type PageName, PICTURES } from './pages'
import { useBookPlaces } from './useBookPlaces'
import { usePaper } from './usePaper'
import { WAY, WayIcons, WayOn } from './WayOn'

export interface BookPage { name: PageName; label: string; content: ReactNode }

type TabName = PageName | 'More'
interface Props { state: GameState; cash: number; pages: BookPage[]; start?: PageName; onClose: () => void }

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/**
 * The bank book, opened over the board. On a laptop two pages lie side by side, with a tab for each of the rest. A phone has a tab for either of
 * the first two and one for all the others. In the old frame it has those two under one another, as its sheets always had.
 */
export function Book({ state, cash, pages, start = 'Your money', onClose }: Props) {
  const id = useId()
  const laid = useBookPlaces()
  const { dialog, close, lost } = usePaper(onClose)
  const { form, sheet, tabs: side } = laid.places
  const split = useOnTable() && form !== 'laptop'
  const [wanted, setWanted] = useState<TabName>(start)
  const body = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const there = wanted === 'More' ? form !== 'laptop' : wanted === 'What you own' || pages.some(({ name }) => name === wanted) // a page may go while it is open
  const open: TabName = !there || (wanted === 'What you own' && !split) ? 'Your money' : wanted
  const tabs: { name: TabName; label: string }[] = form === 'laptop' ? pages : [
    { name: 'Your money', label: split ? 'Each month' : 'Your money' }, ...(split ? [{ name: 'What you own' as const, label: 'What you own' }] : []), { name: 'More', label: 'More' },
  ]
  const inMore = form !== 'laptop' && open !== 'Your money' && open !== 'What you own'
  const chosen: TabName = inMore ? 'More' : open

  // What was pressed may have gone with what it did, and the keyboard must not be left with nothing.
  useEffect(() => {
    if (document.activeElement === document.body) body.current?.focus({ preventScroll: true })
  }, [state])

  const idOf = (name: string, what: 'tab' | 'page') => `${id}${name.replaceAll(' ', '-')}-${what}`

  const turnTo = (name: TabName) => {
    flushSync(() => setWanted(name))
    if (body.current) body.current.scrollTop = 0
  }
  const go: GoToPage = (name, partId) => {
    turnTo(name)
    const part = partId ? document.getElementById(partId) : body.current
    part?.focus({ preventScroll: !partId })
    if (partId) part?.scrollIntoView({ block: 'nearest' })
  }
  const choose = (name: TabName) => {
    audio.play('ui-click')
    turnTo(name)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const at = tabs.findIndex(({ name }) => name === chosen)
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : event.key in STEPS ? (at + STEPS[event.key] + tabs.length) % tabs.length : -1
    if (to < 0) return
    event.preventDefault()
    choose(tabs[to].name)
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[to]?.focus()
  }

  const panel = (name: TabName, tab: TabName, shown: boolean) => ({ id: idOf(name, 'page'), ...(tabs.length > 1 && { role: 'tabpanel', 'aria-labelledby': idOf(tab, 'tab') }), hidden: !shown })
  const halves = split ? { left: panel('Your money', 'Your money', open === 'Your money'), right: panel('What you own', 'What you own', open === 'What you own') } : {}
  const inFirst = open === 'Your money' || open === 'What you own'
  const style = { ...(form === 'side' ? {} : fromTop(sheet)), '--tabs': tabs.length, '--high': `${sheet[3] - sheet[1]}px` } as CSSProperties
  return (
    <PlacesContext value={laid}>
      <dialog {...dialog} className={styles.book} data-form={form} data-tabs={side} data-full={form === 'upright' && sheet[0] === 0 ? '' : undefined} data-on="dusk" style={style} aria-labelledby={id}>
        <header className={styles.header}>
          <h1 id={id} tabIndex={-1} autoFocus className={styles.title}>Bank book</h1>
          {form === 'side' && <p className={styles.cash}>Cash <b>{money(cash)}</b></p>}
        </header>
        <div className={styles.tabs}>
          {tabs.length > 1 && (
            <div ref={list} role="tablist" aria-label="Pages of your bank book" aria-orientation={form === 'side' || side === 'right' ? 'vertical' : undefined} className={styles.list} onKeyDown={onKeyDown}>
              {tabs.map(({ name, label }) => (
                <button key={name} type="button" role="tab" id={idOf(name, 'tab')} aria-selected={name === chosen} aria-controls={idOf(name === 'More' && open !== 'Your money' ? open : name, 'page')} tabIndex={name === chosen ? 0 : -1} className={styles.tab} onClick={() => choose(name)}>
                  {label}{form === 'laptop' && name !== 'More' && <Icon name={PICTURES[name]} size={22} weight={8} />}
                </button>
              ))}
            </div>
          )}
          {form === 'laptop' && <ToMarket state={state} />}
        </div>
        <div className={styles.paper} data-on="paper">
          {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
          <section ref={body} tabIndex={-1} className={styles.body} aria-label="Your balance sheet">
            <PageContext value={go}>
              {pages.map(({ name, content }) => (name === 'Your money'
                ? <div key={name} className={styles.opening} {...(split ? { hidden: !inFirst } : panel(name, name, inFirst))}><HalvesContext value={halves}>{content}</HalvesContext></div>
                : (
                  <div key={name} className={styles.opening} {...panel(name, form === 'laptop' ? name : 'More', open === name)}>
                    {inMore && <button type="button" className={styles.back} onClick={() => go('More' as PageName)}><Icon name="down" size={18} weight={10} />More of the book</button>}
                    {content}
                  </div>
                )))}
              {form !== 'laptop' && (
                <div {...panel('More', 'More', open === 'More')}>
                  <ul className={styles.rest}>
                    <li><ToMarket state={state} way /></li>
                    {pages.slice(1).map(({ name, label }) => <li key={name}><WayOn to={name}>{label}</WayOn></li>)}
                  </ul>
                </div>
              )}
            </PageContext>
          </section>
          <div className={styles.call}><TurnBar onClose={close} /></div>
        </div>
        <div className={styles.foot}><button type="button" className={`button ${styles.close}`} onClick={close}>Close the book</button></div>
      </dialog>
    </PlacesContext>
  )
}

/** Not a page of the book, but the other thing that money is kept in. `way` is for a line of a list. */
function ToMarket({ state, way }: { state: GameState; way?: boolean }) {
  const open = useOpenPanel()
  const unread = useUnread(state)
  return <button type="button" className={way ? WAY : `${styles.tab} ${styles.market}`} onClick={() => { audio.play('ui-click'); open('investor') }}>Stock market{unread && <><span className={text.hidden}>, with a new report</span><Mark /></>}{way ? <WayIcons name="Stock market" /> : <Icon name={PICTURES['Stock market']} size={22} weight={8} />}</button>
}
