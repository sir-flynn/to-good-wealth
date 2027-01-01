import { type CSSProperties, useEffect, useRef } from 'react'
import { audio } from '../../audio'
import type { GameState, Player } from '../../net/protocol'
import { useMyMove } from '../../net/store'
import { useBoard } from '../../scene/store'
import { choose } from '../../scene/world/away'
import { useDoor } from '../../scene/world/useWay'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { BoardHint } from '../guide/BoardHint'
import { TownBar } from '../towns/TownBar'
import { MOVE_PANEL, toMove } from '../turn/movePanel'
import type { Box } from './places'
import { footPlace } from './aside'
import styles from './Edge.module.css'
import { Strip } from './Strip'
import { fromTop, usePlaces } from './usePlaces'

/** For the one button of a strip. Whoever put the card away with the keyboard has lost it, as it has gone with the dice or the card, and so they do again on the way back. */
function useTakesOver() {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
    return () => { setTimeout(() => { if (document.activeElement === document.body) (document.getElementById(MOVE_PANEL) ? toMove() : document.querySelector<HTMLElement>('[data-ways]')?.focus({ preventScroll: true })) }) }
  }, [])
  return ref
}

/** On the edge of the table while the camera is at the whole bay, a dream or the house: what is in view, and how to look at it. */
export function BayStrip({ state }: { state: GameState }) {
  const wide = useBoard((board) => board.wide)
  const dream = useBoard(({ viewing }) => state.dreams.find(({ id }) => id === viewing?.dreamId)?.name)
  const { places: { form } } = usePlaces()
  const beyond = useDoor()
  const needed = useMyMove()
  return (
    <div className={styles.line}><Strip actions={wide && form === 'laptop' && beyond && <Button onClick={() => choose(true)}>Look round the world</Button> /* a phone has it over the board, as the strip has no room */}>
      {wide ? 'The whole bay.' : dream ? `${dream}.` : 'The house.'}{needed && (form === 'laptop' ? ' It is your turn at the table.' : ' It is your turn.')}
      {form === 'laptop' && <span className={styles.how}>{wide ? 'Press a dream or a town to go there. Drag to look round.' : 'Drag to look round.'}</span>}
    </Strip></div>
  )
}

/** The same at somebody's town, whose own words say how to look. */
export function TownStrip({ state, me }: { state: GameState; me: Player }) {
  const { places: { at, form }, height } = usePlaces()
  const box = at.strip
  return box && <div className={styles.town} style={{ left: 0, right: 0, minHeight: box[3] - box[1], ...(form === 'side' ? { top: box[1] } : { bottom: height - box[3] }) }}><TownBar players={state.players} myId={me.id} /></div>
}

interface FoldProps { waits: string; paused: boolean; onShow: () => void }

/** In place of a card on an upright phone that has been put away: what waits, and how to have it back. */
export function FoldedStrip({ waits, paused, onShow }: FoldProps) {
  const ref = useTakesOver()
  return <div className={styles.line}><Strip actions={<Button ref={ref} primary onClick={onShow}>{paused ? 'Show the pause' : 'Show the card'}</Button>}>{waits}</Strip></div>
}

interface FoldButtonProps { folded: boolean; style?: CSSProperties; onFold: () => void }

/** Puts a card on an upright phone away, and has a small one back. */
export function FoldButton({ folded, style, onFold }: FoldButtonProps) {
  const words = folded ? 'Show the card' : 'See the board'
  return (
    <button
      type="button"
      className={styles.fold}
      style={style}
      aria-label={words}
      aria-expanded={!folded}
      title={words}
      onClick={() => {
        audio.play(folded ? 'ui-panel-open' : 'ui-panel-close')
        onFold()
      }}
    >
      <Icon name={folded ? 'up' : 'down'} size={20} weight={9} />
    </button>
  )
}

interface FootProps { state: GameState; aside: Box | null; high: number; news: number; fold?: FoldButtonProps | null }

/** In a line at the foot of the board: how to turn it, and on an upright phone what puts the card away. */
export function BoardFoot({ state, aside, high, news, fold }: FootProps) {
  const { places, width, height } = usePlaces()
  const foot = footPlace(places, width, height, aside, high, news)
  if (!foot) { // an upright phone with a card out, where there is room for no more
    const box = places.at.fold
    return box && <div className={styles.foot} style={{ ...fromTop(box), width: undefined, left: undefined, right: width - box[2] }} data-bay>{fold && <FoldButton {...fold} />}</div>
  }
  const dealt = Boolean(places.at.card)
  const wide = width - foot.left - foot.right
  const hinted = !dealt && (places.form === 'laptop' || (places.form === 'side' ? wide >= 380 : height - foot.bottom! - 160 > news)) // a phone with much to read has no room for it
  return (
    <div className={styles.foot} style={foot} data-bay>
      {hinted && <BoardHint state={state} />}
      {fold && <FoldButton {...fold} />}
    </div>
  )
}
