import { type Ref, useLayoutEffect, useRef } from 'react'
import { money } from '../../net/money'
import type { Card, GameState, Player } from '../../net/protocol'
import { GapNote } from '../afford/GapNote'
import { Purchase } from '../afford/Purchase'
import { SellerSays } from '../affairs/SellerSays'
import { CheckFirst } from '../approach/ApproachChoice'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { useUnfold } from '../common/useUnfold'
import { CardTip } from '../guide/CardTip'
import { HaggleOffer } from '../haggling/HaggleOffer'
import { Offers, OfferWords, Places } from '../haggling/Offers'
import { SellerNews, Story } from '../haggling/SellerNote'
import { Thanks } from '../landmarks/Thanks'
import { dealNote, tightNote } from '../logic/affording'
import { shortfall } from '../logic/borrowing'
import { offerCopy, stageReward } from '../logic/cardCopy'
import { isBought, isDeal, monthlyGain, monthOf } from '../logic/cardMoney'
import { type CardMoves, cardMoves } from '../logic/cardMoves'
import { inReach, lost } from '../logic/haggling'
import { takenCopy } from '../logic/takenCopy'
import { periodOf } from '../logic/words'
import { choosesQuarter, QuarterChoice } from '../quarters/QuarterChoice'
import { WhereItStands } from '../quarters/WhereItStands'
import { Alike } from '../table/Alike'
import { Bars } from '../table/Bars'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import { type Figure, Figures } from '../table/Figures'
import { motion } from '../table/motion'
import { PaperCard } from '../table/PaperCard'
import { usePlaces } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import { PastTheLine } from '../vat/TradeFacts'
import styles from './DealCard.module.css'
import { DealMore } from './DealMore'
import { HardshipNote } from './HardshipNote'
import { InAndOut } from './InAndOut'
import { NotAllYours } from './NotAllYours'
import { type Terms, termsOf } from './terms'
import { WhoseDream } from './WhoseDream'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** Something that could be bought, grown or floated: what it is, what it takes now and brings each month, and its price beside what similar ones sell for. */
export function DealCard(props: Props) {
  const { card, state, me, act, busy } = props
  const { open, toggle, whenSettled, goTo } = useUnfold<'offers' | 'places'>()
  const opener = useRef<HTMLButtonElement>(null)
  const { places: { form }, height } = usePlaces()
  const moves = cardMoves(card, state, me)
  const turned = Boolean(card.offers?.length) && moves.accept !== null ? open : null

  // Turned back, the keyboard is where it was.
  const was = useRef(turned)
  useLayoutEffect(() => {
    if (was.current !== turned && document.activeElement === document.body) opener.current?.focus({ preventScroll: true })
    if (was.current !== turned) motion.turns?.()
    was.current = turned
  }, [turned])

  const owned = me.holdings.find(({ id }) => id === card.holdingId)
  const look = { title: card.title, emblem: !(turned === 'offers' && form === 'side') && <Emblem name={emblemOf(owned ? { ...card, class: owned.class } : card)} square={turned === 'offers'} /> }
  if (turned === 'offers') return <PaperCard key="offers" form="offer" {...look} words={<OfferWords card={card} state={state} me={me} />} answers={<Alike><Offers {...props} whenSettled={whenSettled} goTo={goTo} onBack={() => toggle('offers')} /></Alike>} />

  const terms = termsOf(card, me, true)
  const lower = { card, state, me, act, busy }
  const gap = moves.accept === 'offer' && !card.offers?.length ? shortfall(terms.cost, me, state) : null
  const apart = gap && (form === 'side' || height <= 640) ? gap : null // the terms of a loan stand with the words, where the answers have no room for them
  const tight = turned === 'places' || (moves.accept !== null && Boolean(card.approach) && !card.approach?.check) || (!card.offers?.length && moves.accept !== null && (terms.cost > me.cash || choosesQuarter(card, state)))
  const priceAbove = isDeal(card) && !card.snag && (tight ? form === 'side' || height < 700 : form === 'upright' && height < 600)
  return (
    <PaperCard
      key="deal" form="deal" {...look}
      words={<>
        {apart && <p><GapNote gap={apart} me={me} price={terms.cost} monthly={monthlyGain(card, me)} deal={isDeal(card)} /></p>}
        <DealWords {...props} moves={moves} terms={terms} price={priceAbove && !lost(card)} />
      </>}
      figures={!lost(card) && <DealFigures card={card} me={me} terms={terms} deciding={moves.accept !== null} tight={tight} priceAbove={priceAbove} />}
      answers={(turned === 'places' || moves.finish) && <Alike>{
        turned === 'places' ? <Places {...lower} whenSettled={whenSettled} goTo={goTo} onBack={() => toggle('places')} />
          : moves.finish && <DealAnswers {...lower} told={apart !== null} moves={moves} onTurn={() => toggle('offers')} onPlace={() => toggle('places')} opener={opener} />
      }</Alike>}
    />
  )
}

function DealWords({ card, state, me, moves, terms, price }: Props & { moves: CardMoves; terms: Terms; price: boolean }) {
  const taken = takenCopy(card, me, Boolean(state.encore))
  const reward = moves.accept && (card.kind === 'company' ? stageReward(card, me) : offerCopy(card, me, state).reward)
  return (
    <>
      {!isBought(card) && <HardshipNote state={state} myId={me.id} />}
      {taken && <p className={text.note}>{taken}</p>}
      <SellerNews card={card} />
      <Story card={card} />
      {price && <PriceLines terms={terms} />}
      {isDeal(card) && <><SellerSays card={card} me={me} /><NotAllYours card={card} me={me} /></>}
      {reward && <p>{reward}</p>}
      <Thanks card={card} state={state} />
      {card.help && <p className={text.note}>{card.help}</p>}
      <div className={styles.tip} data-on="dusk"><CardTip card={card} state={state} me={me} moves={moves} /></div>
      <PastTheLine card={card} me={me} />
      <WhoseDream card={card} state={state} me={me} />
      <WhereItStands card={card} state={state} me={me} />
      {(isDeal(card) || card.kind === 'company' || card.lifts) && <DealMore card={card} state={state} me={me} terms={terms} />}
    </>
  )
}

/** What decides it. What a deal does to each month is its player's to work out, and said once it is theirs. Cash that comes in by itself needs no price before it. */
function figuresOf(card: Card, me: Player, { cost, monthly }: Terms): Figure[] {
  const every = { value: `${monthly > 0 ? '+' : ''}${money(monthly)}`, what: `every ${periodOf(me)}` }
  const now = card.effect === 'float' ? { value: money(card.sale?.net ?? card.gain ?? 0), what: 'for you, in cash' } : { value: money(cost), what: card.taken ? 'paid' : 'to pay now' }
  return [...(cost > 0 || card.effect === 'float' || isDeal(card) ? [now] : []), ...(card.taken || !monthOf(card, me) ? (monthly !== 0 || isDeal(card) ? [every] : []) : [])]
}

/** What it costs in all, and what would be a fair price, for a card whose month is in parts. */
const PriceLines = ({ terms: { price, mortgage, worth } }: { terms: Terms }) => (
  <dl className={styles.price}>
    <div><dt>Full price</dt><dd>{money(price)}</dd></div>
    {mortgage > 0 && <div className={styles.lent}><dt>Mortgage in that</dt><dd>{money(mortgage)}</dd></div>}
    <div><dt>Similar ones sell for</dt><dd>{money(worth)}</dd></div>
  </dl>
)

function DealFigures({ card, me, terms, deciding, tight: brief, priceAbove }: { card: Card; me: Player; terms: Terms; deciding: boolean; /** The answers need some of its room. */ tight: boolean; /** What it costs in all stands with the words, where there is no room here. */ priceAbove: boolean }) {
  const { cost, price, mortgage, worth } = terms
  const [first, second] = figuresOf(card, me, terms)
  const month = card.snag ? null : monthOf(card, me) // one with a snag never was what the seller said
  const tight = deciding && (isDeal(card) ? dealNote : tightNote)(cost, me, monthlyGain(card, me))
  const short = deciding && !card.offers?.length && cost > me.cash
  return (
    <div className={styles.figures} data-tight={brief || undefined} data-month={month ? '' : undefined} data-long={(month && !second && first && first.value.length > 7) || undefined} data-wide={(first?.value.length ?? 0) + (second?.value.length ?? 0) > 14 || undefined}>
      {first && <Figures first={first} second={second} />}
      {(tight || short) && <p className={styles.left} data-short={short || undefined}>{tight || `You have ${money(me.cash)}.`}</p>}
      {month && <InAndOut month={month} period={periodOf(me)} />}
      {isDeal(card) && (month ? (
        !priceAbove && <PriceLines terms={terms} />
      ) : (
        <Bars bars={[
          { label: 'Full price', value: money(price), amount: price, lent: mortgage > 0 ? { amount: mortgage, words: `${money(mortgage)} mortgage` } : undefined },
          { label: 'Similar ones sell for', value: money(worth), amount: worth },
        ]} />
      ))}
    </div>
  )
}

function DealAnswers({ card, state, me, act, busy, moves: { accept, finish }, told, onTurn, onPlace, opener }: Props & { moves: CardMoves; /** What a loan would do stands elsewhere. */ told: boolean; onTurn: () => void; onPlace: () => void; opener: Ref<HTMLButtonElement> }) {
  const shared = { card, state, me, act, busy }
  const done = <Button primary={!accept} cue={accept ? 'ui-cancel' : 'ui-confirm'} disabled={busy} onClick={() => act({ type: 'done' })}>{finish}</Button>
  if (!accept) return done
  const survey = card.approach && inReach(card, me.cash) && <CheckFirst approach={card.approach} survey me={me} act={act} busy={busy} />
  if (card.offers?.length) return <>{survey}<HaggleOffer {...shared} onTurn={onTurn} onPlace={onPlace} opener={opener}>{done}</HaggleOffer></>
  return (
    <Purchase
      even talking={told} price={card.cost ?? 0} monthly={monthlyGain(card, me)} deal={isDeal(card)} label={offerCopy(card, me, state).accept} state={state} me={me} act={act} busy={busy}
      yes={choosesQuarter(card, state) && <QuarterChoice {...shared} />} onBuy={() => act({ type: 'buy' })}
    >
      {survey}{done}
    </Purchase>
  )
}
