import { Component, type ErrorInfo, type ReactNode } from 'react'
import styles from './App.module.css'

interface Props {
  /** What to say if this part of the page fails. Without it, the part is quietly left out. */
  problem?: string
  /** A way out for somebody who would sooner do without it. */
  onLeave?: () => void
  children: ReactNode
}

/** Keeps a part that failed to download or draw from taking the whole page with it. */
export class PartBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  /** What is quietly left out would otherwise be noticed by nobody, and by none of the tools that play the game. */
  componentDidCatch(error: unknown, { componentStack }: ErrorInfo) {
    console.error('A part of the page has failed.', error, componentStack)
  }

  render() {
    const { problem, onLeave, children } = this.props
    if (!this.state.failed) return children
    return problem && (
      <div role="alert" className={styles.failed}>
        <p>{problem}</p>
        <button type="button" className="button button-primary" onClick={() => location.reload()}>Reload</button>
        {onLeave && <button type="button" className="button" onClick={() => onLeave()}>Close</button>}
      </div>
    )
  }
}
