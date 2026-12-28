import type { ReactNode } from 'react'
import { useGame, useMe } from '../net/store'
import type { GameState, Player } from '../net/protocol'
import landscape from '../ui/layouts/LandscapeLayout.module.css'
import laptop from '../ui/layouts/LaptopLayout.module.css'
import portrait from '../ui/layouts/PortraitLayout.module.css'
import { isLongRead } from '../ui/logic/craze'
import { MoneyButton } from '../ui/money/MoneyButton'
import { PassportButton } from '../ui/passport/PassportButton'
import { ActionPanel } from '../ui/turn/ActionPanel'
import { useShown } from '../ui/turn/useShown'
import { useLayout } from '../ui/useLayout'
import styles from './Reel.module.css'
import type { Beat } from './script'
import type { useGestures } from './useGestures'

interface Props {
  /** In sight. It stays where it is otherwise, so that it knows what a roll has yet to show. */
  out: boolean
  /** What the viewer may press: the first button above all, or any of them. */
  live: 'first' | 'all' | undefined
  /** The button that the reel is pressing. */
  pressing: Beat['presses']
  nudge?: string
  /** For presses on what is not live. */
  gestures: ReturnType<typeof useGestures>
  /** The viewer has touched it. */
  onTouch: () => void
}

const nothing = () => {}

/** The card and the money, just where a game has them, and nothing else. */
export function Table(props: Props) {
  const state = useGame((game) => game.state)
  const me = useMe()
  return state && me && state.phase !== 'over' && <Seat state={state} myId={me.id} {...props} />
}

function Seat({ state, myId, out, live, pressing, nudge, gestures, onTouch }: Props & { state: GameState; myId: string }) {
  const layout = useLayout()
  const { shown, moving } = useShown(state)
  const me = shown.players.find(({ id }) => id === myId)
  if (!me) return null
  const card = (
    <div className={styles.card} data-live={live} data-pressing={pressing} inert={!live || !out} onPointerDownCapture={onTouch} onKeyDownCapture={onTouch}>
      <ActionPanel state={shown} me={me} moving={moving} />
    </div>
  )
  const hint = live && nudge && <p className={styles.nudge} aria-hidden="true">{nudge}</p>
  const frame = { out, long: isLongRead(shown, moving), gestures }
  if (layout === 'portrait') return <Frame like={`${portrait.sheet} ${styles.sheet}`} {...frame}>{hint}{card}<Money bar={portrait.bar} state={shown} me={me} /></Frame>
  if (layout === 'landscape') return <Frame like={landscape.column} {...frame}>{hint}<Money bar={landscape.bar} state={shown} me={me} />{card}</Frame>
  return <Frame like={laptop.side} {...frame}>{hint}{card}<Money bar={laptop.bar} state={shown} me={me} /></Frame>
}

const Frame = ({ like, out, long, gestures, children }: Pick<Props, 'out' | 'gestures'> & { like: string; long: boolean; children: ReactNode }) => (
  <div className={`${like} ${styles.table} ${long ? styles.long : ''}`} data-out={out} {...gestures}>{children}</div>
)

const Money = ({ bar, state, me }: { bar: string; state: GameState; me: Player }) => (
  <section className={bar} aria-label="Your money" inert>
    <MoneyButton state={state} me={me} open={nothing} />
    <PassportButton state={state} me={me} open={nothing} />
  </section>
)
