import { money } from '../../net/money'
import type { GameState, Holding, Player, Way } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { wayFacts, wayName } from '../logic/owning'
import styles from './Ways.module.css'

interface Props { holding: Holding; ways: Way[]; state: GameState; me: Player; busy: boolean; onTake: (option: 0 | 1, cost: number) => void }

/** The ways to do something up or make a business grow. One that hurts somebody says who, before it is chosen. */
export function Ways({ holding, ways, state, me, busy, onTake }: Props) {
  const compared = ways.some(({ harms }) => harms)
  const builds = holding.kind !== 'business' && !holding.works?.stopped
  return (
    <>
      {builds && <p className={text.quiet}>The scaffolding goes up at once, and the work is finished on your second payday from now.</p>}
      <ul className={styles.ways}>
        {ways.map((way, i) => {
          const option = i === 0 ? 0 : 1
          const short = way.cost - me.cash
          return (
            <li key={option}>
              <Button cue="ui-confirm" disabled={short <= 0 && busy} aria-disabled={short > 0 || undefined} onClick={() => onTake(option, way.cost)}>
                <span className={styles.name}><span>{wayName(holding, way, option, state)}</span> <span>{money(way.cost)}</span></span>
                {wayFacts(holding, way, me).map((fact) => <span key={fact} className={styles.fact}> {fact}</span>)}
                {way.harms ? <strong className={styles.harm}> {way.harms.what} They could take you to court over it.</strong> : compared && <span className={styles.fact}> It hurts nobody else.</span>}
                {short > 0 && <strong className={styles.fact}> You are {money(short)} short.</strong>}
              </Button>
            </li>
          )
        })}
      </ul>
      {ways.some(({ risk }) => risk > 0) && (
        <p className={text.quiet}>{me.cover ? 'Your paid-up cover would halve the cost of overrunning. ' : ''}If it overruns and you cannot pay, the work stops until you can.</p>
      )}
    </>
  )
}
