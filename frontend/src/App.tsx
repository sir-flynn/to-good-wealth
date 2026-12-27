import { lazy, Suspense, useEffect } from 'react'
import styles from './App.module.css'
import { Backdrop } from './Backdrop'
import { Lobby } from './lobby/Lobby'
import { Welcome } from './lobby/Welcome'
import type { Phase } from './net/protocol'
import { useGame } from './net/store'
import { PartBoundary } from './PartBoundary'
import { closeReel, connect, useReelOpen, watchAddress } from './reel/door'
import { Opening } from './reel/Opening'
import type { Screen } from './scene/camera/insets'

// Sound follows the pieces, so it brings three.js with it and must not hold up the first panel.
const AudioDirector = lazy(() => import('./audio/AudioDirector').then((module) => ({ default: module.AudioDirector })))
const Reel = lazy(() => import('./reel/Reel').then((module) => ({ default: module.Reel })))
const Hud = lazy(() => import('./ui/Hud').then((module) => ({ default: module.Hud })))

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
  if (screen === 'welcome') return <Welcome />
  if (screen === 'lobby') return <Lobby />
  return (
    <PartBoundary problem="Part of the game did not load. Your seat is safe, so reload to carry on.">
      <Suspense fallback={<p role="status" className={styles.loading}>Setting the table…</p>}><Hud /></Suspense>
    </PartBoundary>
  )
}
