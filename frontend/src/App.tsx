import { Suspense, useEffect } from 'react'
import styles from './App.module.css'
import { Backdrop } from './Backdrop'
import { Welcome } from './lobby/Welcome'
import type { Phase } from './net/protocol'
import { useGame } from './net/store'
import { PartBoundary } from './PartBoundary'
import { partOf } from './part'
import { closeReel, connect, useReelOpen, watchAddress } from './reel/door'
import { Opening } from './reel/Opening'
import { Reel } from './reel/part'
import type { Screen } from './scene/camera/insets'
import { isAwayAtDinner, leaveDinner, useEvening } from './scene/skyDinner/evening'
import { useAway } from './scene/world/away'
import { useWorldly } from './scene/world/useWay'
import { spare } from './spare'
import { AtDinner } from './ui/dinner/later'

// Sound follows the pieces, so it brings three.js with it and must not hold up the first panel.
const AudioDirector = spare('sound', () => import('./audio/AudioDirector'), 'AudioDirector')
const WorldPanels = spare('world', () => import('./scene/world/WorldPanels'), 'WorldPanels')
const Lobby = partOf(() => import('./lobby/Lobby'), 'Lobby', { needed: true })
const Hud = partOf(() => import('./ui/Hud'), 'Hud', { needed: true })

function screenFor(phase: Phase | undefined): Screen {
  if (!phase) return 'welcome'
  if (phase === 'lobby' || phase === 'over') return phase
  return 'game'
}

export function App() {
  const screen = useGame((game) => screenFor(game.state?.phase))
  const watching = useReelOpen((reel) => reel.open)

  useEffect(watchAddress, [])
  // The reel gives the board back as it goes, which is before this runs.
  useEffect(() => { if (!watching) connect() }, [watching])

  return (
    <>
      <Backdrop screen={screen} watching={watching} />
      <PartBoundary><Suspense><AudioDirector /></Suspense></PartBoundary>
      {watching ? (
        <PartBoundary problem="The introduction did not load. Reload to try again." onLeave={closeReel}>
          <Suspense fallback={<Opening />}><Reel /></Suspense>
        </PartBoundary>
      ) : <Screens screen={screen} />}
    </>
  )
}

function Screens({ screen }: { screen: Screen }) {
  // after the first page is there, and before anybody has typed their name or started
  useEffect(() => {
    if (screen === 'welcome') Lobby.fetch()
    if (screen === 'lobby') Hud.fetch()
  }, [screen])
  if (screen === 'welcome') return <Welcome />
  return <Table screen={screen} />
}

/** The panels of the lobby or the game stay as they are, out of sight and out of reach, while this player looks at somewhere else. */
function Table({ screen }: { screen: Screen }) {
  const abroad = useAway((world) => world.place !== null)
  const dining = useEvening(isAwayAtDinner)
  const away = abroad || dining
  const worldly = useWorldly()
  return (
    <>
      <div className={styles.table} data-away={away || undefined} inert={away}>
        <PartBoundary key={screen === 'lobby' ? 'lobby' : 'game'} problem="Part of the game did not load. Your seat is safe, so reload to carry on.">
          <Suspense fallback={<p role="status" className={styles.loading}>Setting the table…</p>}>{screen === 'lobby' ? <Lobby /> : <Hud />}</Suspense>
        </PartBoundary>
      </div>
      {worldly && <div className={dining ? styles.table : undefined} data-away={dining || undefined} inert={dining}><PartBoundary><Suspense><WorldPanels playing={screen === 'game'} lobby={screen === 'lobby'} /></Suspense></PartBoundary></div>}
      {dining && <PartBoundary problem="The words of the dinner did not load. The game goes on without them." onLeave={leaveDinner}><Suspense><AtDinner /></Suspense></PartBoundary>}
    </>
  )
}
