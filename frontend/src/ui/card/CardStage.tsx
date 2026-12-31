import { useState } from 'react'
import { audio } from '../../audio'
import type { Card, GameState, Player } from '../../net/protocol'
import { AffairNote } from '../affairs/AffairNote'
import { useCashCheck } from '../afford/useCashCheck'
import { CheckFirst } from '../approach/ApproachChoice'
import { ApproachFacts } from '../approach/ApproachFacts'
import { Backing } from '../closing/Backing'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import text from '../common/text.module.css'
import { CrazeStage } from '../craze/CrazeStage'
import { SavedNote } from '../craze/SavedNote'
import { OutcomeNote } from '../fame/OutcomeNote'
import { CardTip } from '../guide/CardTip'
import { CoverNote } from '../insurance/CoverNote'
import { SellerNote } from '../haggling/SellerNote'
import { stageReward } from '../logic/cardCopy'
import { cashNeeded, isAffair, isBought, isDeal, isPersonal, monthlyGain } from '../logic/cardMoney'
import { cardMoves } from '../logic/cardMoves'
import { stageNews } from '../logic/closing'
import { inReach, lost } from '../logic/haggling'
import { mendingOf } from '../logic/mending'
import { wantsTied } from '../logic/offers'
import { TIED } from '../logic/owning'
import { takenCopy } from '../logic/takenCopy'
import { periodOf } from '../logic/words'
import { Thanks } from '../landmarks/Thanks'
import { WhereItStands } from '../quarters/WhereItStands'
import { LetterOutcome } from '../relying/LetterOutcome'
import { LiftNote } from '../relying/LiftNote'
import { ProblemNote } from '../relying/ProblemNote'
import { Noticed } from '../romance/Noticed'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'
import { CardActions } from './CardActions'
import styles from './CardStage.module.css'
import { CompanyFacts } from './CompanyFacts'
import { DealFacts } from './DealFacts'
import { DreamNote } from './DreamNote'
import { HardshipNote } from './HardshipNote'
import { MonthlyLine } from './MonthlyLine'
import { PriceLine } from './PriceLine'
import { ShareFacts } from './ShareFacts'
import { StayFacts } from './StayFacts'
import { useDreamInView } from './useDreamInView'
import { useLeftOut } from './useLeftOut'
import { TradeFacts } from '../vat/TradeFacts'
import { WhoseDream } from './WhoseDream'

/** Upright there may be hardly a line of it below the title. */
const bringIntoView = (story: HTMLElement | null) => { if (matchMedia('(orientation: portrait)').matches) story?.scrollIntoView({ block: 'start' }) }

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** The card on the table: the last question, which is everybody's at once, or one that came to whoever has the turn. */
export const CardStage = (props: Props) => (props.card.kind === 'backing' ? <Backing {...props} /> : <TurnCard {...props} />)

function TurnCard({ card, state, me, act, busy }: Props) {
  useDreamInView(card, state)
  const [told, setTold] = useState<string | null>(null)
  const mine = state.turnId === me.id
  const moves = cardMoves(card, state, me)
  const toBuy = card.kind === 'shares' && Boolean(moves.accept)
  const leftOut = useLeftOut(toBuy)
  const price = cashNeeded(card)
  const unmoved = card.kind === 'giving' && price > me.cash // nobody is counting what they lack
  const check = useCashCheck({ price: moves.accept && !unmoved ? price : 0, monthly: monthlyGain(card, me), stay: card.kind === 'residency', me, leftIsSaid: card.kind === 'shares' })
  const theirs = mine ? undefined : state.players.find((p) => p.id === state.turnId)
  const watching = theirs?.name
  const taken = mine && takenCopy(card, me, Boolean(state.encore))
  const icon: IconName = card.place ? `place:${card.place.category}` : card.effect === 'float' ? 'kind:venture' : `kind:${card.kind}`

  // Once it is settled, what came of it is the news. The question need not be asked again of the player who answered it.
  const outcome = card.publicity?.outcome
  const affair = isAffair(card)
  const spun = Boolean(card.casino?.last)
  const settled = outcome || card.craze?.outcome || mendingOf(card)?.outcome || card.row?.outcome || spun || (card.kind === 'dream' && card.taken)
  // Where the story is the clue to what to do, it always comes first.
  const place = card.craze ? `${styles.question} ${styles.long} ${card.craze.step === 1 ? styles.opening : ''}` : card.row ? `${styles.question} ${styles.long}` : card.publicity || card.residency || affair || card.sayso ? styles.question : card.partner ? styles.introduction : `${styles.story} ${toBuy ? styles.aside : ''} ${told === card.id ? styles.told : ''}`
  const sunk = !isBought(card) && Boolean(state.lastRoll?.freshStart) && state.lastRoll?.playerId === state.turnId // which matters more than the card
  const unwanted = card.kind === 'market' && moves.finish !== null && moves.sells.length === 0
  const answered = watching && outcome // the question stays for whoever may not have finished reading it
  const theirsToSettle = watching && card.kind === 'last' // it is written to whoever is asked
  const story = <p ref={told === card.id ? bringIntoView : undefined} className={`${text.body} ${place} ${answered ? styles.answered : ''}`}>{theirsToSettle ? `That was the last turn ${watching} has. They are choosing what becomes of everything they built.` : watching && isPersonal(card) ? `${watching} was told: “${card.body}”` : card.body}</p>

  // a short screen leaves the story out, and it may be where the clue is
  const tell = leftOut && !settled && place.includes(styles.story) && (
    <button
      type="button"
      className={styles.tell}
      aria-expanded={told === card.id}
      onClick={() => {
        audio.play('ui-click')
        setTold(told === card.id ? null : card.id)
      }}
    >
      The story <Icon name={told === card.id ? 'up' : 'down'} size={14} weight={10} />
    </button>
  )

  return (
    <Stage
      title={card.title}
      icon={icon}
      whose={theirs}
      beside={tell}
      actions={moves.finish && <CardActions card={card} state={state} me={me} moves={moves} act={act} busy={busy} />}
    >
      {sunk && <HardshipNote state={state} myId={me.id} />}
      {(!settled || answered) && story}
      <CrazeStage card={card} state={state} mine={mine} />
      <ProblemNote card={card} cash={me.cash} watching={watching} />
      <SellerNote card={card} mine={mine} short={price > me.cash} />
      {card.kind === 'company' && <CompanyFacts card={card} />}
      {card.kind === 'company' && <TradeFacts card={card} me={me} mine={mine} />}
      {card.approach && mine ? (
        <div className={styles.price}>
          <PriceLine card={card}>{check}</PriceLine>
          {(isDeal(card) ? inReach(card, me.cash) : price <= me.cash) && !card.taken && !lost(card) && <CheckFirst approach={card.approach} survey={isDeal(card)} me={me} act={act} busy={busy} />}
        </div>
      ) : !(card.residency && !card.taken) && !(sunk && unwanted) && <PriceLine card={card}>{check}</PriceLine>}
      <CardTip card={card} state={state} me={me} moves={moves} />
      {mine && <Thanks card={card} state={state} />}
      <SavedNote card={card} legacy={state.legacy} watching={watching} />
      {card.help && <p className={mine ? text.note : text.quiet}>{watching ? `${watching} was told: “${card.help}”` : card.help}</p>}
      <CoverNote card={card} mine={mine} />
      <MonthlyLine card={card} watching={watching} />
      {card.kind === 'company' && moves.accept && <p className={text.quiet}>{stageReward(card, me)}</p>}
      {!isBought(card) && !sunk && <HardshipNote state={state} myId={me.id} />}
      {taken && !card.publicity && !affair && <p className={text.note}>{taken}</p>}
      {outcome && (card.kind === 'letter' ? <LetterOutcome outcome={outcome} watching={watching} /> : <OutcomeNote card={card} outcome={outcome} watching={watching} />)}
      {card.partner && !card.taken && <Noticed partner={card.partner} />}
      {card.kind === 'dream' && card.taken && state.closing && <p className={text.body}>{stageNews(state, me)}</p>}
      {card.approach && !isDeal(card) && <ApproachFacts card={card} approach={card.approach} watching={watching} />}
      {card.residency && !card.taken && <StayFacts residency={card.residency}>{check}</StayFacts>}
      <AffairNote card={card} state={state} me={me} watching={watching} />
      {mine && <LiftNote card={card} />}
      {isDeal(card) && <DealFacts card={card} me={me} mine={mine} period={periodOf(theirs ?? me)} />}
      {isDeal(card) && <TradeFacts card={card} me={me} mine={mine} />}
      {card.kind === 'shares' && <ShareFacts card={card} />}
      {card.kind === 'dream' && mine && !card.taken && <DreamNote card={card} state={state} me={me} />}
      {!card.row && card.kind !== 'caller' && <WhoseDream card={card} state={state} me={me} />} {/* a contract comes before the landing, which will say, and a caller after it */}
      {unwanted && <p className={text.quiet}>{wantsTied(card, me) ? TIED : 'You own nothing this buyer wants.'}</p>}
      {settled && !outcome && !(mine && (card.craze || affair)) && story}
      {mine && <WhereItStands card={card} state={state} me={me} className={styles.where} />}
    </Stage>
  )
}
