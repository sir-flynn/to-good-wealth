import { hasDream } from '../../../net/hasDream'
import { money } from '../../../net/money'
import type { GameState, Player } from '../../../net/protocol'
import { inSentence } from '../../logic/craze'
import { cashProgress, dreamGap, dreamOf, stampProgress } from '../../logic/progress'
import { plural } from '../../logic/words'
import styles from './Faces.module.css'
import type { Face } from './props'

/** What is still to go, the money and the stamps apart, as they stand on two lines where there is less room. */
function toGo(state: GameState, me: Player): string[] {
  const dream = dreamOf(state, me)
  if (!dream) return []
  if (hasDream(me)) return ['Yours']
  const { cash, stamps } = dreamGap(me, dream)
  return cash > 0 ? [money(cash), ...(stamps > 0 ? [`and ${plural(stamps, 'stamp')}`] : [])] : stamps > 0 ? [plural(stamps, 'stamp')] : ['Ready to buy']
}

const toGoWords = (state: GameState, me: Player) => `${toGo(state, me).join(' ')}${/\d/.test(toGo(state, me)[0] ?? '') ? ' to go' : ''}`

export const dreamFace: Face = {
  nameOf: (state, me) => { const dream = dreamOf(state, me); return dream ? `Your dream, ${inSentence(dream.name)}, ${toGoWords(state, me)}` : 'Your dream' },
  Shown: ({ state, me, lies }) => {
    const dream = dreamOf(state, me)
    if (!dream) return <span className={styles.dream}><b className={styles.label}>Your dream</b></span> // a pale frame, until there is one
    if (lies === 'low') return <span className={styles.dream}><b className={styles.label}>Dream</b></span>
    if (lies === 'line') return <span className={`${styles.dream} ${styles.line}`}><span>{toGo(state, me).join(' ')}</span></span>
    return (
      <span className={`${styles.dream} ${lies === 'short' ? styles.short : ''}`}>
        <img className={styles.picture} src={`/dreams/${dream.id}.webp`} alt="" decoding="async" />
        {lies === 'up' && <b className={styles.title}>{dream.name}</b>}
        <span className={styles.words}>{toGo(state, me).map((part) => <span key={part}>{part} </span>)}{lies === 'up' && me.ring === 'outer' && /to go$/.test(toGoWords(state, me)) && <span className={styles.rest}>to go</span>}</span>
        {!hasDream(me) && <span className={styles.bar}><i style={{ width: `${((cashProgress(me, dream) + stampProgress(me, dream)) / 2) * 100}%` }} /></span>}
      </span>
    )
  },
}
