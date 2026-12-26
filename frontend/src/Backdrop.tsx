import { Component, lazy, Suspense, type ReactNode } from 'react'
import styles from './App.module.css'
import type { Screen } from './scene/camera/insets'

class DownloadError extends Error {}

// three.js is most of the download, so the first panel does not wait for it.
const GameCanvas = lazy(() =>
  import('./scene/GameCanvas')
    .then((module) => ({ default: module.GameCanvas }))
    .catch((cause: unknown) => {
      throw new DownloadError('The board did not download', { cause })
    }),
)

const NOT_DOWNLOADED = 'The 3D board did not finish loading. Check your connection, then reload the page.'
const NOT_DRAWN = "This browser can't draw the 3D board. Turn on hardware acceleration, or try another browser."

/** The game is still playable from its panels, so a failed scene leaves the painted sky and a way to fix it. */
class SceneBoundary extends Component<{ children: ReactNode }, { problem: string | null }> {
  state = { problem: null }

  static getDerivedStateFromError(error: unknown) {
    return { problem: error instanceof DownloadError ? NOT_DOWNLOADED : NOT_DRAWN }
  }

  render() {
    const { problem } = this.state
    return problem ? <p className={styles.noScene}>{problem}</p> : this.props.children
  }
}

export function Backdrop({ screen }: { screen: Screen }) {
  return (
    <div className={styles.backdrop} data-screen={screen}>
      <SceneBoundary>
        <Suspense>
          <GameCanvas screen={screen} />
        </Suspense>
      </SceneBoundary>
    </div>
  )
}
