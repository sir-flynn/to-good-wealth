import { Component, lazy, Suspense, type ReactNode, useEffect } from 'react'
import styles from './App.module.css'
import type { Screen } from './scene/camera/insets'
import { fetchFinish } from './scene/effects/finishing'
import { useBoard } from './scene/store'
import { useAway } from './scene/world/away'
import { PRESETS } from './settings/presets'
import { useSettings } from './settings/store'
import { BOARD, untilThere, useMissing } from './spare'

// three.js is most of the download, so the first panel does not wait for it. The finish of the level comes beside it, for the first picture.
const GameCanvas = lazy(async () => {
  const [module] = await Promise.all([untilThere(BOARD, () => import('./scene/GameCanvas')), fetchFinish(PRESETS[useSettings.getState().drawnQuality], BOARD)])
  return { default: module.GameCanvas }
})

const NOT_DOWNLOADED = 'The 3D board did not finish loading. Check your connection. If it does not come, reload the page.'
const NOT_DRAWN = "This browser can't draw the 3D board. Turn on hardware acceleration, or try another browser."

const STOPPED = 'The picture of the board has stopped. Reload the page to have it back.'

const isBoardMissing = ({ parts }: ReturnType<typeof useMissing.getState>) => parts.some(({ what }) => what === BOARD)

/** The board is asked for until it is there. Meanwhile nothing waits for its picture, and the painted sky says why there is none. */
function Coming() {
  const missing = useMissing(isBoardMissing)
  useEffect(() => {
    if (!missing) return
    useBoard.setState({ picture: 'failed' })
    return () => useBoard.setState({ picture: 'loading' })
  }, [missing])
  return missing && <p role="status" className={styles.noScene}>{NOT_DOWNLOADED}</p>
}

/** The game is still playable from its panels, so a failed scene leaves the painted sky and a way to fix it. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    useBoard.setState({ picture: 'failed' })
  }

  render() {
    return this.state.failed ? <p className={styles.noScene}>{NOT_DRAWN}</p> : this.props.children
  }
}

/** The reel fills the window from its first moment, and has words of its own if there is no picture. */
export function Backdrop({ screen, watching }: { screen: Screen; watching: boolean }) {
  // nothing stands in front of it, so it has the whole window
  const alone = useBoard((board) => board.alone)
  const away = useAway((world) => world.folded)
  const stopped = useBoard((board) => board.picture === 'failed')
  const missing = useMissing(isBoardMissing)
  return (
    <div className={styles.backdrop} data-whole={alone || away || undefined} data-screen={watching ? 'reel' : screen}>
      <SceneBoundary>
        <Suspense fallback={<Coming />}>
          <GameCanvas screen={screen} />
        </Suspense>
        {stopped && !missing && <p role="status" className={styles.noScene}>{STOPPED}</p>}
      </SceneBoundary>
    </div>
  )
}
