import { lazy, Suspense } from 'react'
import styles from './App.module.css'
import { Backdrop } from './Backdrop'
import { Lobby } from './lobby/Lobby'
import { Welcome } from './lobby/Welcome'
import type { Phase } from './net/protocol'
import { useGame } from './net/store'
import { PartBoundary } from './PartBoundary'
import type { Screen } from './scene/camera/insets'

// Sound follows the pieces, so it brings three.js with it and must not hold up the first panel.
const AudioDirector = lazy(() => import('./audio/AudioDirector').then((module) => ({ default: module.AudioDirector })))
const Hud = lazy(() => import('./ui/Hud').then((module) => ({ default: module.Hud })))

function screenFor(phase: Phase | undefined): Screen {
  if (!phase) return 'welcome'
  if (phase === 'lobby' || phase === 'over') return phase
  return 'game'
}

export function App() {
  const screen = useGame((game) => screenFor(game.state?.phase))
  return (
    <>
      <Backdrop screen={screen} />
      <PartBoundary><Suspense><AudioDirector /></Suspense></PartBoundary>
      {screen === 'welcome' && <Welcome />}
      {screen === 'lobby' && <Lobby />}
      {(screen === 'game' || screen === 'over') && (
        <PartBoundary problem="Part of the game did not load. Your seat is safe, so reload to carry on.">
          <Suspense fallback={<p role="status" className={styles.loading}>Setting the table…</p>}><Hud /></Suspense>
        </PartBoundary>
      )}
    </>
  )
}
