import { type HTMLAttributes, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { audio } from '../../audio'
import { money } from '../../net/money'
import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { useUnread } from '../investor/useUnread'
import { useOpenPanel } from '../panels'
import { Opened } from '../table/Opened'
import { type SheetTab, TAB, tabIds } from '../table/SheetTabs'
import { Mark } from '../table/Slip'
import { useWindow } from '../table/useWindow'
import styles from './Book.module.css'
import { HalvesContext } from './Page'
import { type GoToPage, PageContext, type PageName, PICTURES } from './pages'
import { WAY, WayIcons, WayOn } from './WayOn'

export interface BookPage { name: PageName; label: string; content: ReactNode }

type TabName = PageName | 'More'
interface Props { state: GameState; cash: number; pages: BookPage[]; start?: PageName; onClose: () => void }

/** The bank book. On a laptop two pages lie side by side, with a tab for each of the rest. A phone has a tab for either of the first two and one for all the others. */
export function Book({ state, cash, pages, start = 'Your money', onClose }: Props) {
  const id = useId()
  const laptop = useWindow().places.form === 'laptop'
  const [wanted, setWanted] = useState<TabName>(start)
  const body = useRef<HTMLElement>(null)

  const there = wanted === 'More' ? !laptop : wanted === 'What you own' || pages.some(({ name }) => name === wanted) // a page may go while it is open
  const open: TabName = !there || (wanted === 'What you own' && laptop) ? 'Your money' : wanted
  const inFirst = open === 'Your money' || open === 'What you own'
  const inMore = !laptop && !inFirst
  const tabs: SheetTab[] = laptop ? pages.map(({ name, label }) => ({ name, label, icon: PICTURES[name] }))
    : [{ name: 'Your money', label: 'Each month' }, { name: 'What you own' }, { name: 'More', opens: tabIds(id, inMore ? open : 'More').page }]

  // What was pressed may have gone with what it did, and the keyboard must not be left with nothing.
  useEffect(() => {
    if (document.activeElement === document.body) body.current?.focus({ preventScroll: true })
  }, [state])

  const turnTo = (name: TabName) => {
    flushSync(() => setWanted(name))
    body.current?.parentElement?.scrollTo(0, 0)
  }
  const go: GoToPage = (name, partId) => {
    turnTo(name)
    const part = partId ? document.getElementById(partId) : body.current
    part?.focus({ preventScroll: !partId })
    if (partId) part?.scrollIntoView({ block: 'nearest' })
  }

  const panel = (name: TabName, tab: TabName, shown: boolean): HTMLAttributes<HTMLElement> => ({ id: tabIds(id, name).page, ...(tabs.length > 1 && { role: 'tabpanel', 'aria-labelledby': tabIds(id, tab).tab }), hidden: !shown })
  const halves = laptop ? {} : { left: panel('Your money', 'Your money', open === 'Your money'), right: panel('What you own', 'What you own', open === 'What you own') }
  return (
    <Opened
      title="Bank book" look="book" closes="Close the book" onClose={onClose}
      note={<>Cash <b>{money(cash)}</b></>}
      tabs={{ label: 'Pages of your bank book', list: tabs, chosen: inMore ? 'More' : open, onChoose: (name) => turnTo(name as TabName), id }}
      beside={laptop && <ToMarket state={state} />}
    >
      <section ref={body} tabIndex={-1} className={styles.pages} aria-label="Your balance sheet">
        <PageContext value={go}>
          {pages.map(({ name, content }) => (name === 'Your money'
            ? <div key={name} className={styles.opening} {...(laptop ? panel(name, name, inFirst) : { hidden: !inFirst })}><HalvesContext value={halves}>{content}</HalvesContext></div>
            : (
              <div key={name} className={styles.opening} {...panel(name, laptop ? name : 'More', open === name)}>
                {inMore && <button type="button" className={styles.back} onClick={() => go('More' as PageName)}><Icon name="down" size={18} weight={10} />More of the book</button>}
                {content}
              </div>
            )))}
          {!laptop && (
            <div {...panel('More', 'More', open === 'More')}>
              <ul className={styles.rest}>
                <li><ToMarket state={state} way /></li>
                {pages.slice(1).map(({ name, label }) => <li key={name}><WayOn to={name}>{label}</WayOn></li>)}
              </ul>
            </div>
          )}
        </PageContext>
      </section>
    </Opened>
  )
}

/** Not a page of the book, but the other thing that money is kept in. `way` is for a line of a list. */
function ToMarket({ state, way }: { state: GameState; way?: boolean }) {
  const open = useOpenPanel()
  const unread = useUnread(state).length > 0
  return <button type="button" className={way ? WAY : TAB} onClick={() => { audio.play('ui-click'); open('investor') }}>Stock market{unread && <><span className={text.hidden}>, with a new report</span><Mark /></>}{way ? <WayIcons name="Stock market" /> : <Icon name={PICTURES['Stock market']} size={22} weight={8} />}</button>
}
