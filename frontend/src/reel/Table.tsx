import { type ReactNode, useRef } from 'react'
import { useGame, useMe } from '../net/store'
import type { GameState, Player } from '../net/protocol'
import { useCover } from '../scene/useCover'
import landscape from '../ui/layouts/LandscapeLayout.module.css'
import laptop from '../ui/layouts/LaptopLayout.module.css'
import portrait from '../ui/layouts/PortraitLayout.module.css'
import { MoneyButton } from '../ui/money/MoneyButton'
import { PassportButton } from '../ui/passport/PassportButton'
import { ActionPanel } from '../ui/turn/ActionPanel'
import { useShown } from '../ui/turn/useShown'
import { useLayout } from '../ui/useLayout'
import styles from './Reel.module.css'

interface Props {
  /** In sight. It stays where it is otherwise, so that it knows what a roll has yet to show. */
  out: boolean
  /** The viewer may press the card. */ live: boolean
  /** The reel is pressing it. */
  pressing: boolean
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

function Seat({ state, myId, out, live, pressing, onTouch }: Props & { state: GameState; myId: string }) {
  const layout = useLayout()
  const { shown, moving } = useShown(state)
  const me = shown.players.find(({ id }) => id === myId)
  if (!me) return null
  const card = (
    <div className={styles.card} data-live={live || undefined} data-pressing={pressing || undefined} inert={!live || !out} onPointerDownCapture={onTouch} onKeyDownCapture={onTouch}>
      <ActionPanel state={shown} me={me} moving={moving} />
    </div>
  )
  if (layout === 'portrait') return <Sheet out={out}>{card}<Money bar={portrait.bar} state={shown} me={me} /></Sheet>
  if (layout === 'landscape') return <div className={`${landscape.column} ${styles.table}`} data-out={out}><Money bar={landscape.bar} state={shown} me={me} />{card}</div>
  return <div className={`${laptop.side} ${styles.table}`} data-out={out}>{card}<Money bar={laptop.bar} state={shown} me={me} /></div>
}

/** On an upright phone the camera has to know how much of the board this hides. */
function Sheet({ out, children }: { out: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useCover(ref)
  return <div ref={ref} className={`${portrait.sheet} ${styles.sheet} ${styles.table}`} data-out={out}>{children}</div>
}

const Money = ({ bar, state, me }: { bar: string; state: GameState; me: Player }) => (
  <section className={bar} aria-label="Your money" inert>
    <MoneyButton state={state} me={me} open={nothing} />
    <PassportButton me={me} open={nothing} />
  </section>
)
