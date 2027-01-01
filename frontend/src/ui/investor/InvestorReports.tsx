import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import type { GameState, Holding, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { audio } from '../../audio'
import { Explain } from '../common/Explain'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { marketShut, otherShares, reportOf } from '../logic/investing'
import { type Asked, askedNews } from '../logic/owning'
import { readIn, useRead } from '../logic/slips/read'
import { useOpenPanel } from '../panels'
import { Opened } from '../table/Opened'
import { TAB } from '../table/SheetTabs'
import { Mark } from '../table/Slip'
import { useWindow } from '../table/useWindow'
import { useAction } from '../turn/useAction'
import { cardPrice, CardSharePage, CardShares, SETS_PRICE, whenSold } from './CardShares'
import { Choice } from './Choice'
import { CompanyReport } from './CompanyReport'
import { Ended } from './Ended'
import styles from './Folder.module.css'
import { NewMark } from './NewMark'
import { cardPage, companyPage, endedPage, endedWords, firstPage, howMany, isNew, moved, type Page, pageNow, pays } from './pages'
import page from './Page.module.css'
import { Certificate, SmallChart } from './PriceChart'
import { useSaid } from './useSaid'
import { useReads } from './useUnread'

interface Props { state: GameState; me: Player; onClose: () => void }

const TRADING = 'Buy and sell shares on your turn, before you roll, and at any time while others play. The headline of a report moves the price. The figures below it hint at how the company is really doing.'
const ENDS = <>In the end each one is bought or goes bust.<Explain about="buying and selling shares">{TRADING}</Explain></>
const LESSON = 'At best, a share ends at two or three times its last price. At worst, it ends at nothing. A lower price does not make a company safer. Its figures tell you that.'

/** A folder with the companies anyone may back, the shares that came on cards, and how earlier companies turned out. */
export function InvestorReports({ state, me, onClose }: Props) {
  const { act, busy } = useAction()
  const { form } = useWindow().places
  const openPanel = useOpenPanel()
  const error = useGame((game) => game.error)
  const [read, setRead] = useState(() => readIn(useRead.getState(), state, me).reports) // as it was when the folder was opened, and each that has been looked at since
  const [wanted, setWanted] = useState<Page | null>(() => firstPage(state, me, read))
  const [asked, setAsked] = useState<Asked>()
  useReads(state, me)

  const { companies = [], endings = [] } = state
  const cards = otherShares(state, me)
  const { company, ending, card } = pageNow(state, wanted)
  const at = company?.id ?? ending?.id ?? card?.id
  const reading = company && reportOf(company)
  if (reading && !read.includes(reading)) setRead([...read, reading])
  const two = form === 'laptop'
  const sold = asked ? askedNews(asked, state, me) : null
  const sell = (holding: Holding, qty: number, sum: number) => {
    setAsked({ turnNo: state.turnNo, before: holding, sum, sold: qty })
    act({ type: 'quickSale', holdingId: holding.id, qty })
  }
  const turnTo = (next: Page) => {
    setAsked(undefined)
    setWanted(next)
  }

  // A way in from the page itself goes as it is pressed, so a keyboard is brought to what it led to.
  const shown = useRef<HTMLDivElement>(null)
  const was = useRef(at)
  useEffect(() => {
    if (was.current === at) return
    was.current = at
    if (document.activeElement === document.body) shown.current?.focus()
  }, [at])

  const ended = endings.length > 0 && (
    <section className={styles.part} aria-label="How others turned out">
      <h2>How others turned out</h2>
      <ul>{[...endings].reverse().map((each) => <Choice key={each.id} name={each.name} words={endedWords(each)} chosen={each.id === at} onChoose={() => turnTo(endedPage(each))} />)}</ul>
    </section>
  )
  const lessons = <div className={styles.lessons}><p>{ENDS}</p><p>{LESSON}</p></div>
  const holding = cards.find(({ id }) => id === card?.id)
  const news = <CardNews news={sold} refused={asked && !sold ? error : null} />

  // two pages have the list on the first of them, and a phone has it in place of tabs
  const list = (
    <nav className={two ? styles.choices : styles.tabs} aria-label="In the folder" onKeyDown={step}>
      {two && <div className={styles.head}><h2>Three companies</h2><span>a share</span><p>{ENDS}</p></div>}
      <ul>
        {companies.map((each) => {
          const fresh = isNew(read, each)
          return (
            <Choice
              key={each.id} name={each.name} chosen={each.id === at} onChoose={() => turnTo(companyPage(each))} label={fresh ? 'new report' : undefined} tab={!two}
              {...(two && { price: each.price, words: `${moved(each)}${fresh ? '.' : ''}`, icon: <SmallChart prices={each.reports.map(({ price }) => price)} />, children: fresh && <NewMark /> })}
              {...(!two && fresh && { children: <Mark /> })}
            />
          )
        })}
        {!two && (cards.length > 0 || card) && <Choice name="From cards" tab chosen={Boolean(card)} onChoose={() => cards[0] && turnTo(cardPage(cards[0]))} />}
      </ul>
      {two && cards.length > 0 && (
        <>
          <div className={styles.head}><h2>From cards</h2><span>a share</span></div>
          <ul>
            {cards.map((each) => (
              <Choice key={each.id} name={each.name} chosen={each.id === at} onChoose={() => turnTo(cardPage(each))} price={cardPrice(state, each)} words={`${howMany(each.qty)}, ${pays(each.cashflow)}`} icon={<Certificate />} />
            ))}
          </ul>
          <p className={styles.note}>{SETS_PRICE}, and {whenSold(me)}</p>
        </>
      )}
      {two && <p className={styles.note}>{LESSON}</p>}
      {two && ended}
    </nav>
  )

  return (
    <Opened title="Shares" look="folder" closes="Close the folder" beside={two ? <button type="button" className={TAB} onClick={() => { audio.play('ui-click'); openPanel('statement') }}>Bank book<Icon name="kind:payday" size={22} weight={8} /></button> : list} onClose={onClose}>
      <div className={styles.folder}>
        {two && list}
        <div ref={shown} tabIndex={-1} className={styles.shown}>
          {company && <CompanyReport key={at} company={company} state={state} me={me} open={!marketShut(state, me)} act={act} busy={busy} more={!two && <>{lessons}{ended}</>} />}
          {ending && <Ended key={at} ending={ending} myId={me.id} />}
          {card && two && holding && <CardSharePage key={at} holding={holding} state={state} me={me} busy={busy} onSell={sell} news={news} />}
          {card && !(two && holding) && (
            <div className={page.page}>
              <div className={page.told}>
                {news}
                {!two && cards.length > 0 ? <CardShares holdings={cards} state={state} me={me} busy={busy} onSell={sell} /> : <p>You have no {two ? card.name : 'more'} shares from cards.</p>}
              </div>
            </div>
          )}
          {!company && !ending && !card && <div className={page.page}><div className={page.told}><p>No company has shares for sale just now.</p></div></div>}
        </div>
      </div>
    </Opened>
  )
}

/** What came of a sale, or why there was none. */
function CardNews({ news, refused }: { news: string | null; refused: string | null | undefined }) {
  const said = useSaid(news)
  return (
    <>
      <p ref={said} role="status" tabIndex={-1} className={news ? page.done : text.hidden}>{news}</p>
      {refused && <p role="alert" className={page.done}>{refused}</p>}
    </>
  )
}

/** The arrows go from one thing in the folder to the next, and open it. */
function step(event: KeyboardEvent<HTMLElement>) {
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  const all = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[data-choice]')]
  const from = all.indexOf(document.activeElement as HTMLButtonElement)
  if (!by || from < 0) return
  event.preventDefault()
  const next = all[(from + by + all.length) % all.length]
  next.focus()
  next.click()
}
