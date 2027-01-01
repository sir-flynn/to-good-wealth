import { Component, lazy, Suspense, type ReactNode } from 'react'
import styles from './App.module.css'
import type { Screen } from './scene/camera/insets'
import { fetchFinish } from './scene/effects/finishing'
import { useBoard } from './scene/store'
import { useAway } from './scene/world/away'
import { PRESETS } from './settings/presets'
import { useSettings } from './settings/store'

class DownloadError extends Error {}

// three.js is most of the download, so the first panel does not wait for it. The finish of the level comes beside it, for the first picture.
const GameCanvas = lazy(() =>
  Promise.all([import('./scene/GameCanvas'), fetchFinish(PRESETS[useSettings.getState().drawnQuality])])
    .then(([module]) => ({ default: module.GameCanvas }))
    .catch((cause: unknown) => {
      throw new DownloadError('The board did not download', { cause })
    }),
)

const NOT_DOWNLOADED = 'The 3D board did not finish loading. Check your connection, then reload the page.'
const NOT_DRAWN = "This browser can't draw the 3D board. Turn on hardware acceleration, or try another browser."

const STOPPED = 'The picture of the board has stopped. Reload the page to have it back.'

/** The game is still playable from its panels, so a failed scene leaves the painted sky and a way to fix it. */
class SceneBoundary extends Component<{ children: ReactNode }, { problem: string | null }> {
  state = { problem: null }

  static getDerivedStateFromError(error: unknown) {
    return { problem: error instanceof DownloadError ? NOT_DOWNLOADED : NOT_DRAWN }
  }

  componentDidCatch() {
    useBoard.setState({ picture: 'failed' })
  }

  render() {
    const { problem } = this.state
    return problem ? <p className={styles.noScene}>{problem}</p> : this.props.children
  }
}

/** The reel fills the window from its first moment, and has words of its own if there is no picture. */
export function Backdrop({ screen, watching }: { screen: Screen; watching: boolean }) {
  // nothing stands in front of it, so it has the whole window
  const alone = useBoard((board) => board.alone)
  const away = useAway((world) => world.folded)
  const stopped = useBoard((board) => board.picture === 'failed')
  return (
    <div className={styles.backdrop} data-whole={alone || away || undefined} data-screen={watching ? 'reel' : screen}>
      <SceneBoundary>
        <Suspense>
          <GameCanvas screen={screen} />
        </Suspense>
        {stopped && <p role="status" className={styles.noScene}>{STOPPED}</p>}
      </SceneBoundary>
    </div>
  )
}
