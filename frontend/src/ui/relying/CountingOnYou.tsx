import { hasDream } from '../../net/hasDream'
import { money } from '../../net/money'
import type { GameState, Player, Relying } from '../../net/protocol'
import text from '../common/text.module.css'
import { capital, changeOf, nextInLine, standingOf } from '../logic/relying'
import styles from './CountingOnYou.module.css'
import { Size } from './Size'

const ABOUT = 'What you do on the way up leaves people who count on you. Each has a size. After your dream they bring you problems, and putting one right costs two paydays if it is small, three and a half if it is large and five if it is very large.'
const BEFORE = ' Before then they may write to you, and that costs a fifth as much to put right.'

/** Who counts on this player, why, and what made each of them bigger or smaller. */
export function CountingOnYou({ state, me }: { state: GameState; me: Player }) {
  const next = nextInLine(state, me)
  return (
    <div>
      <p className={text.quiet}>{ABOUT}{!hasDream(me) && BEFORE}</p>
      {next && (
        <p className={styles.next}>
          {next.when}: <strong>{next.who}</strong>.{me.next?.cost ? ` ${money(me.next.cost)} to put it all right.` : ''}
        </p>
      )}
      <ul className={styles.list}>{me.relying?.map((group) => <Group key={group.group} group={group} waits={group.group === 'town' && !hasDream(me)} />)}</ul>
    </div>
  )
}

function Group({ group, waits }: { group: Relying; /** Not until there is a dream. */ waits: boolean }) {
  const change = changeOf(group)
  return (
    <li className={waits || group.size === 0 ? styles.quiet : undefined}>
      <p className={styles.head}>
        <strong>{group.name}</strong>
        <span className={styles.standing}><Size size={group.size} />{standingOf(group)}</span>
      </p>
      <p className={styles.why}>{capital(group.why)}.</p>
      {change && <p className={text.quiet}>{change}</p>}
    </li>
  )
}
