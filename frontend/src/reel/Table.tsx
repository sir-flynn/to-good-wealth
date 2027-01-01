import { type ComponentProps, type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { hasDream } from '../net/hasDream'
import { money } from '../net/money'
import type { GameState, Player } from '../net/protocol'
import { useGame, useMe } from '../net/store'
import { latestChange } from '../ui/logic/cash'
import { thingsOf, touchedBy } from '../ui/logic/things'
import { FACES } from '../ui/table/faces'
import { layOf } from '../ui/table/lay'
import { type Height, MoveCard } from '../ui/table/MoveCard'
import { holdsOf, useMovement } from '../ui/table/moving/useMovement'
import { plainNews } from '../ui/table/plainNews'
import { Table as RealTable } from '../ui/table/Table'
import { Thing } from '../ui/table/Thing'
import { Throw } from '../ui/table/Throw'
import { usePlaces } from '../ui/table/usePlaces'
import { useStill } from '../ui/table/useStill'
import { useMove } from '../ui/turn/useMove'
import { useShown } from '../ui/turn/useShown'
import { WorldLine } from '../ui/world/WorldLine'
import { cardRoom, headOf, isLow, useFrame } from './frame'
import styles from './Reel.module.css'
import type { Beat } from './script'
import type { useGestures } from './useGestures'

interface Props {
  /** What is in sight. The table stays where it is otherwise, so that it knows what a roll has yet to show. */
  lies: Beat['table']
  /** What the viewer may press: the first button above all, or any of them. */
  live: 'first' | 'all' | undefined
  /** The button that the reel is pressing. */
  pressing: Beat['presses']
  nudge?: string
  /** For presses on what is not live. */
  gestures: ReturnType<typeof useGestures>
  /** The viewer has touched the card. */
  onTouch: () => void
}

/** A story on a narrow phone on its side has the whole width, so what is in the bank book stands above it, as in a game. */
function DealtCard({ story, cash, ...card }: ComponentProps<typeof MoveCard> & { story: boolean }) {
  const { places } = usePlaces()
  return <MoveCard {...card} cash={story && !places.at.book ? cash : undefined} />
}

/** The table of a game, with this player's things and their move, and nobody else round it. */
export function Table(props: Props) {
  const state = useGame((game) => game.state)
  const me = useMe()
  return state && me && state.phase !== 'over' && <Laid state={state} myId={me.id} {...props} />
}

/** Whether the last change of their cash is all that has changed since the picture before. After some turns that nobody saw it would explain nothing. */
function useExplained({ cash, cashMoves }: Player): boolean {
  const [seen, setSeen] = useState({ cash, explained: false })
  if (seen.cash === cash) return seen.explained
  const now = { cash, explained: latestChange(cashMoves)?.change === cash - seen.cash }
  setSeen(now)
  return now.explained
}

const UNMEASURED: Height = { stands: 0, whole: 0, least: 0 }

function Laid({ state, myId, lies, live, pressing, nudge, gestures, onTouch }: Props & { state: GameState; myId: string }) {
  const { shown, moving } = useShown(state)
  const me = shown.players.find(({ id }) => id === myId)!
  const told = useStill(shown, moving)
  const move = useMove(shown, me, moving)
  const { inner } = useFrame()
  const [{ least }, setHeight] = useState(UNMEASURED)
  const onHeight = useCallback((next: Height) => setHeight((was) => (was.least === next.least ? was : next)), [])
  const { card } = shown
  const dealt = lies === 'move' && layOf(move.moment, true) === 'dealt'
  const story = Boolean(card?.publicity)
  const high = inner.height >= inner.width && least ? Math.min(least, cardRoom(inner, story)) : undefined // without its emblem, which leaves the picture more
  const { act, busy } = move.props
  const { book, ...rest } = plainNews(told, me, false)
  const slips: ReturnType<typeof plainNews> = { ...rest, ...(useExplained(me) && book && { book }) }
  const touched = card ? touchedBy(card, shown, me) : me.ring === 'inner' ? 'keys' : 'book'
  const Moves = useMovement()
  const now = (
    <RealTable
      moment={{ ring: me.ring, seats: 0, dealt, touched, story, need: high, least: high }}
      under={Moves && (
        <Moves
          card={dealt && !moving ? `${move.props.moment}-${move.moment}` : ''} into={touched} asKey={/property|business/.test(card?.kind ?? '')} taken={Boolean(card?.taken)} away={false}
          turnId={shown.turnId} ring={me.ring} won={hasDream(me)} stamps={me.stamps.length} roll={shown.lastRoll?.seq ?? 0} holds={holdsOf(me)} broke={false}
          lies={JSON.stringify([dealt, lies, touched, slips])}
        />
      )}
      mine
      move={lies === 'move' && !moving && (
        <div className={styles.move} data-dealt={dealt || undefined}>
          {live && nudge && <p className={styles.nudge} aria-hidden="true">{nudge}</p>}
          <div className={styles.card} inert={!live} onPointerDownCapture={onTouch} onKeyDownCapture={onTouch}>
            {dealt ? <DealtCard move={move} onHeight={onHeight} story={story} cash={money(me.cash)} /> : <Throw state={shown} me={me} act={act} busy={busy} />}
          </div>
        </div>
      )}
      things={thingsOf(me).map((name) => {
        const { nameOf, Shown } = FACES[name]
        return <Thing key={name} thing={name} name={nameOf(told, me)} slips={slips[name]}>{(how) => <Shown state={told} me={me} lies={how} />}</Thing>
      })}
      seats={null}
      board={lies === 'things' && shown.world && <div className={styles.headline}><WorldLine state={shown} /></div>}
    />
  )
  const before = useRef(now)
  useEffect(() => { if (lies) before.current = now })
  return (
    <div className={styles.table} style={{ '--head': `${headOf(inner)}px` } as CSSProperties} inert={!lies} data-out={Boolean(lies)} data-live={live} data-pressing={pressing} data-low={isLow(inner) || undefined} {...gestures}>
      {lies ? now : before.current /* as it lay last, for as long as it takes to go */}
    </div>
  )
}
