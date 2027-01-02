import type { GameState, Player } from '../../../net/protocol'
import styles from './Faces.module.css'
import type { Face } from './props'

const BARS = 5

/** What the shares held today were worth at each of the last reports. The last bar is the same report for all of them. What had no report then, and shares from cards, which never have one, count with what they cost. */
function worths({ companies = [] }: GameState, { holdings }: Player): number[] {
  const held = holdings.filter(({ kind }) => kind === 'shares')
  if (held.length === 0) return []
  const reports = Math.min(BARS, Math.max(1, ...held.map(({ class: id }) => companies.find((company) => company.id === id)?.reports.length ?? 1)))
  return Array.from({ length: reports }, (_, i) => held.reduce((sum, { class: id, qty, price }) => {
    const told = companies.find((company) => company.id === id)?.reports ?? []
    return sum + qty * (told[told.length - reports + i]?.price ?? price)
  }, 0))
}

export const sharesFace: Face = {
  nameOf: (_, { holdings }) => {
    const held = holdings.filter(({ kind }) => kind === 'shares')
    return held.length === 0 ? 'Shares, none yet' : `Shares in ${held.map(({ name }) => name).join(', ')}`
  },
  Shown: ({ state, me, lies }) => {
    const bars = worths(state, me)
    const most = Math.max(1, ...bars)
    return (
      <span className={`${styles.shares} ${lies === 'line' ? styles.line : lies === 'short' ? styles.short : ''}`}>
        <b className={styles.label}>Shares</b>
        {lies !== 'low' && <span className={styles.chart}>{bars.map((worth, i) => <i key={i} style={{ height: `${Math.max(8, (worth / most) * 100)}%` }} />)}</span>}
      </span>
    )
  },
}
