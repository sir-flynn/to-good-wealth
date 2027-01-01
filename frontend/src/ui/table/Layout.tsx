import { useCallback, useContext, useEffect, useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import { useGame } from '../../net/store'
import { endRoom, makesRoom, useCeremony } from '../../scene/honours/room'
import { lookBack, lookWide, recentre, useBoard } from '../../scene/store'
import { leaveTown, useGuide } from '../../scene/town/guide'
import { useAway } from '../../scene/world/away'
import { FlyButton } from '../hobby/FlyButton'
import { useUnread } from '../investor/useUnread'
import { cardMoves } from '../logic/cardMoves'
import { needsWidth } from '../logic/craze'
import { caseToAnswer, openDecisions } from '../logic/decisions'
import { knows } from '../logic/hobby'
import { type AllSlips, inOrder, slipsFor } from '../logic/slips'
import { type ThingName, thingsOf, touchedBy } from '../logic/things'
import { DreamReady } from '../money/DreamReady'
import type { OpenPanel, PanelName } from '../panels'
import { atSeat } from '../players/at'
import { CallContext } from '../turn/CallContext'
import { useBeside } from '../turn/BeforeRoll'
import { isThere } from '../turn/Decision'
import { hasCard } from '../turn/Decisions'
import { useSettled } from '../turn/settled'
import { type Move, useMove } from '../turn/useMove'
import { useTell } from '../turn/useTell'
import { useLayout } from '../useLayout'
import { type AsideNeeds, asidePlace } from './aside'
import { Brand } from './Brand'
import { Corner, Flag } from './Corner'
import { Cover } from './Cover'
import { BayStrip, BoardFoot, FoldButton, FoldedStrip, TownStrip } from './Edge'
import { FACES } from './faces'
import { Headlines } from './Headlines'
import { layOf } from './lay'
import { type Height, MoveCard } from './MoveCard'
import type { Moment, Places } from './places'
import { holdsOf, useMovement } from './moving/useMovement'
import { plainNews } from './plainNews'
import { Seats } from './Seats'
import { Table } from './Table'
import { Thing } from './Thing'
import { Throw } from './Throw'
import { useLate } from './useLate'
import { usePlaces } from './usePlaces'
import { useStill } from './useStill'
import { Ways } from './Ways'

interface LayoutProps { state: GameState; me: Player; moving: boolean; open: OpenPanel }

const OPENS: Record<ThingName, PanelName> = { dream: 'dream', book: 'statement', keys: 'owned', passport: 'passport', shares: 'investor', plate: 'plate' }

/** What the card of a move is about. News that is on no card is about the dream, or the money. */
function aboutIn({ moment, props: { buyer } }: Move, state: GameState, me: Player): ThingName {
  if (moment === 'dream') return buyer === me ? 'dream' : 'book'
  if (moment === 'choose') return me.ring === 'inner' ? 'keys' : 'book'
  return state.card && (moment === 'card' || moment === 'letter' || moment === 'sleeping') ? touchedBy(state.card, state, me) : 'book'
}

const waitsIn = ({ moment, props: { state } }: Move): string =>
  moment === 'paused' ? 'The game is paused' : moment === 'choose' ? 'A deal is waiting' : state.card && /card|letter|sleeping/.test(moment) ? `${state.card.title} is waiting` : 'There is news for you'

/** "Things on the table": place cards along the top, this player's things at the front edge, and the move at the right or under a thumb. Where each stands is said by `places.ts`. */
export function TableLayout({ state, me, moving, open }: LayoutProps) {
  const layout = useLayout()
  const upright = layout === 'portrait'
  const move = useMove(state, me, moving, layout !== 'laptop')
  const told = useStill(state, moving)
  const unread = useUnread(told)
  const mine = useGame((game) => game.mine)
  const out = useBoard((board) => board.wide || board.looking)
  const wide = useBoard((board) => board.wide)
  const town = useGuide(({ at, hint }) => at !== null || hint)
  const askedTown = useGuide(({ at, asked }) => at !== null && asked)
  const away = useAway((world) => world.folded)
  const ceremony = useCeremony(({ playerId }) => makesRoom(state, me.id, playerId))
  const late = useLate(state.deadline)
  const call = useContext(CallContext)?.key
  const [height, setHeight] = useState<Height>({ stands: 0, whole: 0, least: 0 })
  const [news, setNews] = useState(0)
  const onHeight = useCallback((next: Height) => setHeight((was) => (was.stands === next.stands && was.whole === next.whole && was.least === next.least ? was : next)), [])

  // Putting a card away lasts only for the moment, so nothing that waits is hidden for longer than that.
  const moment = `${state.turnNo}-${state.phase}-${state.card?.id ?? ''}-${state.pause?.on ?? ''}-${call ?? ''}-${late}`
  const [folded, setFolded] = useState('')
  const put = upright && folded === moment
  const makesWay = upright && (away || ceremony || wide || askedTown)
  useEffect(() => { if (call) lookWide(false) }, [call]) // what is asked lies where the bay has its strip

  const lay = layOf(move.moment, state.turnId === me.id || move.needed)
  const dealt = lay === 'dealt'
  const hides = dealt && (put || makesWay)
  const strip = !dealt && (out || town)
  const bare = strip || (!dealt && (put || makesWay)) // no small card either
  const story = dealt && (move.moment === 'sleeping' || (/card|letter/.test(move.moment) && needsWidth(state)))
  const fold = () => {
    if (ceremony) endRoom() // the ceremony goes on behind the move
    if (out) { lookBack(); lookWide(false) }
    if (askedTown) leaveTown()
    if (put || makesWay) return setFolded('')
    recentre()
    setFolded(moment)
  }

  const need = dealt && upright && height.whole ? height.whole : undefined
  const where: Moment = {
    ring: me.ring, seats: state.players.length, playing: state.players.findIndex(({ id }) => id === told.turnId),
    dealt: dealt && !hides, touched: aboutIn(move, state, me), story, need, least: need && height.least, folded: hides, strip,
  }
  const slips = slipsFor(told, me, mine)
  const laid = useBeside({ state, me, mine }, layout !== 'laptop')
  const calm = lay === 'dice' && !(laid.any || late || me.still || state.encore || state.pause || state.call || (me.ring === 'outer' && knows(me, 'wings'))) // nothing but the dice
  const plain = plainNews(told, me, unread)
  if (layout === 'landscape' && dealt) delete plain.dream // it lies in the lower row then, where there is no room for a slip, and its face says the same
  const on = state.card && /card|letter|sleeping/.test(move.moment)
  const lies = dealt ? !hides : lay === 'small' && !bare && on
  const wanted = dealt && !hides && Boolean(on && state.card!.kind === 'market' && cardMoves(state.card!, state, me).sells.length)
  const Moves = useMovement()
  const beside: AsideNeeds = { crowded: laid.full && lay === 'dice', dice: lay === 'dice', news, asked: Boolean((state.pause && !state.pause.on) || state.call || me.still), slip: Boolean(plain.dream ?? slips.dream.length) }
  const settles = useDealing({ move, state, me, slips, moment, hidden: bare, back: () => {
    if (ceremony) endRoom()
    lookBack()
    lookWide(false)
    if (askedTown) leaveTown()
    setFolded('')
  } })
  const [posted, setPosted] = useState('') // which letters have been looked at, as what wants nothing is opened only once
  const post = `${state.turnNo} ${slips.post.length}`
  const openPanel: OpenPanel = (panel) => {
    if (panel === 'letters') {
      if (settles('post')) return
      setPosted(post)
    }
    open(panel)
  }
  const openSeat = (id?: string) => {
    if (id) atSeat(id)
    open('table')
  }

  return (
    <Table
      moment={where}
      under={Moves && (
        <Moves
          card={lies ? `${move.props.moment}-${move.moment}` : ''} into={where.touched} asKey={Boolean(on && /property|business/.test(state.card!.kind))} taken={Boolean(on && state.card!.taken && state.turnId === me.id)} away={put || makesWay}
          turnId={told.turnId} ring={me.ring} won={hasDream(me)} stamps={me.stamps.length} roll={state.lastRoll?.seq ?? 0} holds={holdsOf(me)} broke={Boolean(state.lastRoll?.freshStart) && state.lastRoll?.playerId === me.id}
          lies={JSON.stringify([dealt, hides, strip, where.touched, plain, slips])}
        />
      )}
      mine={move.needed}
      going={moving || dealt}
      full={dealt || beside.asked || news > 0}
      move={<>{lay === 'dice' && <Telling key={moment} state={state} me={me} mine={mine} />}<MoveHere move={move} dealt={dealt} lays={!bare && !calm} story={story} beside={beside} onHeight={onHeight} /></>}
      things={thingsOf(me).map((name) => {
        const { nameOf, Shown } = FACES[name]
        return <Thing key={name} thing={name} name={nameOf(told, me)} slips={[...(plain[name] ?? []), ...slips[name]]} wanted={name === 'keys' && wanted} onOpen={() => { if (!settles(name)) open(OPENS[name]) }}>{(lies) => <Shown state={told} me={me} lies={lies} />}</Thing>
      })}
      strip={hides ? <FoldedStrip waits={waitsIn(move)} paused={Boolean(state.pause?.on)} onShow={fold} /> : strip && (town ? <TownStrip state={state} me={me} /> : <BayStrip state={state} />)}
      seats={<Seats state={told} me={me} slips={slips.seats} onOpen={openSeat} />}
      corner={<><Brand /><Flag state={told} me={me} open={open} /><Corner open={openPanel} letters={slips.post.filter(({ key }) => hasCard(key) || posted !== post).map(({ words }) => words)} /></>}
      board={<Beside state={state} me={me} open={open} beside={beside} high={dealt || bare || calm ? 0 : height.stands} onNews={setNews} fold={upright && !strip && !calm ? { folded: !dealt && bare, onFold: fold } : null} />}
    />
  )
}

interface Dealing { move: Move; state: GameState; me: Player; slips: AllSlips; moment: string; /** What lies by the dice is put away, and comes back with the press. */ hidden: boolean; /** Has the table as it is when nobody looks elsewhere, for the card to lie on. */ back: () => void }

/** A press on a thing, or on the envelope, deals the card that its slip wants settled, and says so. Once that has been looked at, the next press opens the thing, as somebody who will not settle it yet still has to get at the rest. So does the first, where a slip has no card on the page to deal. */
function useDealing({ move, state, me, slips, moment, hidden, back }: Dealing) {
  const [looked, setLooked] = useState({ moment: '', cards: [] as string[] })
  return (on: ThingName | 'post'): boolean => {
    if (move.moment !== 'roll') return false
    const before = looked.moment === moment ? looked.cards : []
    const waits = [...(on === 'dream' && openDecisions(state, me).includes('dream') ? ['dream'] : []), ...inOrder(slips[on]).map(({ key }) => key).filter(hasCard)].filter((name) => hidden || isThere(name))
    const card = waits.find((name) => !before.includes(name))
    if (!card) return false
    setLooked({ moment, cards: [...before, card] })
    back()
    useSettled.setState({ deal: card })
    return true
  }
}

/** Keeps in mind what a turn has told, for what is told once. */
function Telling({ state, me, mine }: { state: GameState; me: Player; mine: Parameters<typeof useTell>[2] }) {
  useTell(state, me, mine)
  return null
}

interface Here { move: Move; dealt: boolean; lays: boolean; story: boolean; beside: AsideNeeds; onHeight: (height: Height) => void }

const asideIn = (places: Places, width: number, height: number, beside: Here['beside']) => asidePlace(places, width, height, beside)

/** The card that is dealt, or else the dice and the small card, which both hang from the place of the dice. */
function MoveHere({ move, dealt, lays, story, beside, onHeight }: Here) {
  const { places, width, height } = usePlaces()
  const { state, me, act, busy } = move.props
  if (dealt) return <MoveCard move={move} onHeight={onHeight} cash={story && !places.at.book ? money(me.cash) : undefined} />
  const aside = asideIn(places, width, height, beside)
  return (
    <>
      {beside.dice && <Throw state={state} me={me} act={act} busy={busy} />}
      {lays && aside && (
        <MoveCard
          move={move}
          aside={aside}
          foot={beside.dice || places.form === 'upright'}
          onHeight={onHeight}
          brief={places.form !== 'laptop' && beside.asked}
          inside={<DreamReady state={state} me={me} />}
          below={beside.dice && <FlyButton state={state} me={me} act={act} busy={busy} closed={Boolean(caseToAnswer(state, me))} />}
        />
      )}
    </>
  )
}

interface BesideProps extends Pick<LayoutProps, 'state' | 'me' | 'open'> { beside: Here['beside']; high: number; onNews: (height: number) => void; fold: Parameters<typeof FoldButton>[0] | null }

/** All that stands over the board and is not the move. */
function Beside({ state, me, open, beside, high, onNews, fold }: BesideProps) {
  const { places, width, height } = usePlaces()
  const aside = asideIn(places, width, height, beside)
  return (
    <>
      <Headlines state={state} open={open} onHeight={onNews} />
      <BoardFoot state={state} aside={aside} high={high} news={beside.news} fold={fold} />
      <Ways players={state.players} dreams={state.dreams} myId={me.id} news={beside.news} onFold={fold?.onFold} />
      <Cover aside={aside} high={high} news={beside.news} />
    </>
  )
}
