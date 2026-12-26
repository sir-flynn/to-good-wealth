import type { GameState } from '../../net/protocol'
import { Button } from '../common/Button'
import type { OpenPanel } from '../panels'
import { Log } from './Log'
import styles from './LogPanel.module.css'

export function LogPanel({ state, open }: { state: GameState; open: OpenPanel }) {
  return (
    <section className={styles.panel} aria-label="What just happened">
      <Log state={state} limit={2} />
      <Button className={styles.all} onClick={() => open('table')}>Everything so far</Button>
    </section>
  )
}
